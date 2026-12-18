package com.fortmed.azure.web;

import com.fortmed.azure.model.AvailabilityRecord;
import com.fortmed.azure.model.Enums.Reason;
import com.fortmed.azure.model.Room;
import com.fortmed.azure.model.RoomType;
import com.fortmed.azure.service.RoomService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class RoomController {
    private final RoomService service;
    public RoomController(RoomService service) { this.service = service; }

    record TypeReq(String name, int capacity, BigDecimal ratePerNight, String description) {}
    record RoomReq(String roomNumber, Long roomTypeId, Boolean inService) {}
    record BlockReq(List<Long> roomIds, LocalDate startDate, LocalDate endDate, Reason reason, String note) {}

    @GetMapping("/room-types") public List<RoomType> types() { return service.types(); }
    @PostMapping("/room-types") public RoomType addType(@RequestBody TypeReq r) { return service.saveType(null, r.name(), r.capacity(), r.ratePerNight(), r.description()); }
    @PutMapping("/room-types/{id}") public RoomType editType(@PathVariable Long id, @RequestBody TypeReq r) { return service.saveType(id, r.name(), r.capacity(), r.ratePerNight(), r.description()); }

    @GetMapping("/rooms") public List<Room> rooms() { return service.rooms(); }
    @PostMapping("/rooms") public Room addRoom(@RequestBody RoomReq r) { return service.saveRoom(null, r.roomNumber(), r.roomTypeId(), r.inService()); }
    @PutMapping("/rooms/{id}") public Room editRoom(@PathVariable Long id, @RequestBody RoomReq r) { return service.saveRoom(id, r.roomNumber(), r.roomTypeId(), r.inService()); }

    @GetMapping("/availability")
    public List<RoomService.Row> availability(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
                                              @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut) {
        return service.availability(checkIn, checkOut);
    }
    @GetMapping("/availability/records") public List<AvailabilityRecord> records() { return service.records(); }
    @PostMapping("/availability/block") public List<AvailabilityRecord> block(@RequestBody BlockReq r) {
        return service.block(r.roomIds(), r.startDate(), r.endDate(), r.reason(), r.note());
    }
    @DeleteMapping("/availability/{id}") public void release(@PathVariable Long id) { service.release(id); }
}
