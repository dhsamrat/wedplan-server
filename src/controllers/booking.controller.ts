
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../config/auth.js";
import { getDB } from "../config/db.js";

// ==========================================
// Create Booking
// ==========================================

export const createBooking = async (
  req: Request,
  res: Response
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    if (session.user.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Only customers can create bookings.",
      });
    }

    const customerId = session.user.id;

    const {
      serviceId,
      eventDate,
      eventLocation,
      message,
    } = req.body;

    if (
      typeof serviceId !== "string" ||
      !ObjectId.isValid(serviceId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    if (
      typeof eventDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid event date.",
      });
    }

    const parsedEventDate = new Date(
      `${eventDate}T00:00:00.000Z`
    );

    if (
      Number.isNaN(parsedEventDate.getTime()) ||
      parsedEventDate.toISOString().slice(0, 10) !== eventDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event date.",
      });
    }

    if (
      parsedEventDate.getTime() <
      new Date().setUTCHours(0, 0, 0, 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Event date cannot be in the past.",
      });
    }

    if (
      typeof eventLocation !== "string" ||
      !eventLocation.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Event location is required.",
      });
    }

    if (
      message !== undefined &&
      typeof message !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking message.",
      });
    }

    const db = getDB();

    const servicesCollection = db.collection("services");
    const bookingsCollection = db.collection("bookings");

    const service = await servicesCollection.findOne({
      _id: new ObjectId(serviceId),
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    if (
      service.status !== "approved" ||
      service.isActive !== true
    ) {
      return res.status(400).json({
        success: false,
        message: "This service is not available for booking.",
      });
    }

    if (service.vendorId === customerId) {
      return res.status(403).json({
        success: false,
        message: "You cannot book your own service.",
      });
    }

    const existingBooking = await bookingsCollection.findOne({
      serviceId,
      customerId,
      eventDate: parsedEventDate,
      status: {
        $in: ["pending", "accepted"],
      },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message:
          "You already have an active booking for this service on this date.",
      });
    }

    const booking = {
      serviceId,
      customerId,
      vendorId: service.vendorId,
      eventDate: parsedEventDate,
      eventLocation: eventLocation.trim(),
      message: typeof message === "string" ? message.trim() : "",
      status: "pending" as const,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await bookingsCollection.insertOne(booking);

    return res.status(201).json({
      success: true,
      message: "Booking request submitted successfully.",
      booking: {
        _id: result.insertedId,
        ...booking,
      },
    });
  } catch (error) {
    console.error("Create booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create booking.",
    });
  }
};

// ==========================================
// Get Customer's Own Bookings
// ==========================================

export const getMyBookings = async (
  req: Request,
  res: Response
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    if (session.user.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Only customers can view their bookings.",
      });
    }

    const customerId = session.user.id;
    const db = getDB();

    const bookings = await db
      .collection("bookings")
      .aggregate([
        { $match: { customerId } },
        { $sort: { createdAt: -1 } },
        {
          $addFields: {
            serviceObjectId: {
              $convert: {
                input: "$serviceId",
                to: "objectId",
                onError: null,
                onNull: null,
              },
            },
          },
        },
        {
          $lookup: {
            from: "services",
            localField: "serviceObjectId",
            foreignField: "_id",
            as: "service",
          },
        },
        {
          $unwind: {
            path: "$service",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            serviceObjectId: 0,
          },
        },
      ])
      .toArray();

    return res.status(200).json({
      success: true,
      totalBookings: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get customer bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load your bookings.",
    });
  }
};

// ==========================================
// Cancel Customer Booking
// ==========================================

export const cancelBooking = async (
  req: Request,
  res: Response
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    if (session.user.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Only customers can cancel bookings.",
      });
    }

    const bookingId = req.params.id;

    if (
      typeof bookingId !== "string" ||
      !ObjectId.isValid(bookingId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const db = getDB();
    const bookingsCollection = db.collection("bookings");

    const booking = await bookingsCollection.findOne({
      _id: new ObjectId(bookingId),
      customerId: session.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending bookings can be cancelled.",
      });
    }

    const result = await bookingsCollection.updateOne(
      {
        _id: new ObjectId(bookingId),
        customerId: session.user.id,
        status: "pending",
      },
      {
        $set: {
          status: "cancelled",
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(409).json({
        success: false,
        message: "Booking could not be cancelled. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully.",
    });
  } catch (error) {
    console.error("Cancel booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking.",
    });
  }
};

// ==========================================
// Get Vendor Booking Requests
// ==========================================

export const getVendorBookingRequests = async (
  req: Request,
  res: Response
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    if (session.user.role !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only vendors can view booking requests.",
      });
    }

    const vendorId = session.user.id;
    const db = getDB();

    const bookings = await db
      .collection("bookings")
      .aggregate([
        {
          $match: { vendorId },
        },
        {
          $sort: { createdAt: -1 },
        },
        {
          $addFields: {
            serviceObjectId: {
              $convert: {
                input: "$serviceId",
                to: "objectId",
                onError: null,
                onNull: null,
              },
            },
            customerObjectId: {
              $convert: {
                input: "$customerId",
                to: "objectId",
                onError: null,
                onNull: null,
              },
            },
          },
        },
        {
          $lookup: {
            from: "services",
            localField: "serviceObjectId",
            foreignField: "_id",
            as: "service",
          },
        },
        {
          $unwind: {
            path: "$service",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "user",
            localField: "customerObjectId",
            foreignField: "_id",
            as: "customer",
          },
        },
        {
          $unwind: {
            path: "$customer",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            serviceObjectId: 0,
            customerObjectId: 0,
            "customer.emailVerified": 0,
            "customer.createdAt": 0,
            "customer.updatedAt": 0,
          },
        },
      ])
      .toArray();

    return res.status(200).json({
      success: true,
      totalRequests: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get vendor booking requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load booking requests.",
    });
  }
};



// ==========================================
// Accept / Reject Vendor Booking Request
// ==========================================

const updateVendorBookingStatus = async (
  req: Request,
  res: Response,
  status: "accepted" | "rejected"
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    if (session.user.role !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only vendors can manage booking requests.",
      });
    }

    const bookingId = req.params.id;

    if (
      typeof bookingId !== "string" ||
      !ObjectId.isValid(bookingId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const db = getDB();
    const bookingsCollection = db.collection("bookings");

    // Verify booking belongs to this vendor
    const booking = await bookingsCollection.findOne({
      _id: new ObjectId(bookingId),
      vendorId: session.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking request not found.",
      });
    }

    // Only pending bookings can be updated
    if (booking.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: "Only pending booking requests can be updated.",
      });
    }

    // Update booking status
    const result = await bookingsCollection.updateOne(
      {
        _id: new ObjectId(bookingId),
        vendorId: session.user.id,
        status: "pending",
      },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(409).json({
        success: false,
        message: "Booking status could not be updated. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        status === "accepted"
          ? "Booking request accepted successfully."
          : "Booking request rejected successfully.",
    });
  } catch (error) {
    console.error("Update vendor booking status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update booking status.",
    });
  }
};

// Accept Booking
export const acceptBooking = async (
  req: Request,
  res: Response
) => {
  return updateVendorBookingStatus(req, res, "accepted");
};

// Reject Booking
export const rejectBooking = async (
  req: Request,
  res: Response
) => {
  return updateVendorBookingStatus(req, res, "rejected");
};
