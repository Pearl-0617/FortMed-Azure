package com.fortmed.azure.model;

/** All fixed-value lists used by the system. */
public final class Enums {
    private Enums() {}
    public enum Role { ADMINISTRATOR, STAFF }
    public enum ReservationStatus { PENDING, CONFIRMED, CANCELLED }
    public enum Reason { BOOKED, BLOCKED, MAINTENANCE }
    public enum Topic { PRICING, BOOKING, PAYMENT, CANCELLATION, FACILITIES, OTHER }
    public enum InquiryStatus { NEW, IN_PROGRESS, RESOLVED }
    public enum PayMethod { GCASH, MAYA, BANK_TRANSFER, CASH }
    public enum PayStatus { PENDING_VERIFICATION, VERIFIED, REJECTED, REFUNDED }
    public enum RequestType { CANCELLATION, REBOOKING }
    public enum RequestStatus { PENDING, APPROVED, REJECTED }
    public enum RefundStatus { NONE, REQUESTED, APPROVED, REFUNDED, REJECTED }
}
