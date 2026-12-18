package com.fortmed.azure.service;

import static com.fortmed.azure.config.ApiException.bad;
import static com.fortmed.azure.config.ApiException.conflict;
import static com.fortmed.azure.config.ApiException.notFound;

import com.fortmed.azure.config.CurrentUser;
import com.fortmed.azure.model.AvailabilityRecord;
import com.fortmed.azure.model.Enums.Reason;
import com.fortmed.azure.model.Room;
import com.fortmed.azure.model.RoomType;
import com.fortmed.azure.repo.AvailabilityRepo;
import com.fortmed.azure.repo.RoomRepo;
import com.fortmed.azure.repo.RoomTypeRepo;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-011 to FR-014, FR-049, FR-050, FR-056: room types, rooms and availability. */
@Service
public class RoomService {
    private final RoomTypeRepo types;
    private final RoomRepo rooms;
    private final AvailabilityRepo avail;
    private final ActivityLogService log;
    private final CurrentUser me;

    public RoomService(RoomTypeRepo types, RoomRepo rooms, AvailabilityRepo avail, ActivityLogService log, CurrentUser me) {
        this.types = types; this.rooms = rooms; this.avail = avail; this.log = log; this.me = me;
    }

    public record Row(Room room, boolean available, Reason reason, String note) {}

    public List<RoomType> types() { return types.findAll(); }
    public List<Room> rooms() { List<Room> l = rooms.findAll(); l.sort(Comparator.comparing(r -> r.roomNumber)); return l; }

    /** FR-012, FR-013: which rooms are free between two dates, and why the others are not. */
    public List<Row> availability(LocalDate in, LocalDate out) {
        checkDates(in, out);
        Map<Long, AvailabilityRecord> byRoom = new HashMap<>();
        for (AvailabilityRecord a : avail.overlappingAll(in, out)) byRoom.putIfAbsent(a.room.id, a);
        List<Row> rows = new ArrayList<>();
        for (Room r : rooms()) {
            AvailabilityRecord a = byRoom.get(r.id);
            if (!r.inService) rows.add(new Row(r, false, Reason.MAINTENANCE, "Out of service"));
            else if (a != null) rows.add(new Row(r, false, a.reason, a.note));
            else rows.add(new Row(r, true, null, null));
        }
        return rows;
    }

    public List<AvailabilityRecord> records() {
        return avail.findByEndDateGreaterThanEqualOrderByStartDate(LocalDate.now());
    }

    /** FR-049, FR-050: lock the rooms, check each one again, then save all records or none. */
    @Transactional
    public List<AvailabilityRecord> block(List<Long> roomIds, LocalDate start, LocalDate end, Reason reason, String note) {
        if (roomIds == null || roomIds.isEmpty()) throw bad("Select at least one room.");
        if (reason == null) throw bad("Choose a reason.");
        checkDates(start, end);
        Set<Long> ids = new LinkedHashSet<>(roomIds);
        List<Room> locked = rooms.lockAll(ids);
        if (locked.size() != ids.size()) throw notFound("One of the rooms no longer exists.");
        List<AvailabilityRecord> saved = new ArrayList<>();
        for (Room r : locked) {
            if (!r.inService) throw conflict("Room " + r.roomNumber + " is out of service. Nothing was saved.");
            if (!avail.overlapping(r.id, start, end).isEmpty())
                throw conflict("Room " + r.roomNumber + " is not available for those dates. Nothing was saved.");
            AvailabilityRecord a = new AvailabilityRecord();
            a.room = r; a.startDate = start; a.endDate = end; a.reason = reason; a.note = note; a.createdBy = me.name();
            avail.save(a);
            saved.add(a);
            log.log("AVAILABILITY", a.id, "marked " + reason, null, "Room " + r.roomNumber + " " + start + " to " + end, note);
        }
        return saved;
    }

    @Transactional
    public void release(Long id) {
        AvailabilityRecord a = avail.findById(id).orElseThrow(() -> notFound("Record not found."));
        if (a.reservationId != null) throw bad("This room is held by a reservation. Cancel or move the reservation instead.");
        avail.delete(a);
        log.log("AVAILABILITY", id, "released", a.reason, "Room " + a.room.roomNumber + " " + a.startDate + " to " + a.endDate, null);
    }

    @Transactional
    public RoomType saveType(Long id, String name, int capacity, BigDecimal rate, String description) {
        if (name == null || name.isBlank() || capacity < 1 || rate == null || rate.signum() <= 0)
            throw bad("Enter a name, a capacity of at least 1, and a rate above zero.");
        RoomType t = id == null ? new RoomType() : types.findById(id).orElseThrow(() -> notFound("Room type not found."));
        BigDecimal old = t.ratePerNight;
        t.name = name.trim(); t.capacity = capacity; t.ratePerNight = rate; t.description = description;
        types.save(t);
        log.log("ROOM_TYPE", t.id, id == null ? "created" : "updated", old, rate, name);
        return t;
    }

    @Transactional
    public Room saveRoom(Long id, String roomNumber, Long typeId, Boolean inService) {
        if (roomNumber == null || roomNumber.isBlank() || typeId == null) throw bad("Enter the room number and type.");
        RoomType t = types.findById(typeId).orElseThrow(() -> notFound("Room type not found."));
        Room r = id == null ? new Room() : rooms.findById(id).orElseThrow(() -> notFound("Room not found."));
        boolean newService = inService == null || inService;
        // FR-056: a room with an upcoming booking can not be taken out of service
        if (id != null && r.inService && !newService && avail.existsUpcoming(r.id, Reason.BOOKED, LocalDate.now()))
            throw conflict("Room " + r.roomNumber + " has an upcoming booking. Cancel or move the booking first.");
        boolean old = r.inService;
        r.roomNumber = roomNumber.trim(); r.roomType = t; r.inService = newService;
        rooms.save(r);
        log.log("ROOM", r.id, id == null ? "created" : "updated", old, newService, roomNumber);
        return r;
    }

    private static void checkDates(LocalDate in, LocalDate out) {
        if (in == null || out == null || !out.isAfter(in)) throw bad("The end date must be after the start date.");
    }
}
