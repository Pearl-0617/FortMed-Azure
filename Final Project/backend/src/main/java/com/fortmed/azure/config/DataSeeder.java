package com.fortmed.azure.config;

import com.fortmed.azure.model.*;
import com.fortmed.azure.model.Enums.*;
import com.fortmed.azure.repo.*;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates the initial admin account, official room types, rooms, and response templates when the database is empty. */
@Component
@ConditionalOnProperty(name = "fortmed.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {
    private final UserRepo users;
    private final RoomTypeRepo types;
    private final RoomRepo rooms;
    private final TemplateRepo templates;
    private final PasswordEncoder enc;

    public DataSeeder(UserRepo users, RoomTypeRepo types, RoomRepo rooms, TemplateRepo templates, PasswordEncoder enc) {
        this.users = users;
        this.types = types;
        this.rooms = rooms;
        this.templates = templates;
        this.enc = enc;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (users.count() > 0) return;

        // Administrator account only
        user("System Administrator", "admin", "admin123", Role.ADMINISTRATOR);

        // Cebu Club Fort Med Resort Official Room Types (Dec–May Peak / Jun–Nov Off-Peak)
        RoomType dlx = type("DELUXE", 2, "2846.00", "Good for 2 persons (Jun–Nov: ₱2,625.00). Breakfast not included.");
        RoomType dlxSup = type("DELUXE SUPERIOR", 2, "3108.00", "Good for 2 persons (Jun–Nov: ₱2,888.00). Breakfast not included.");
        RoomType dlxPre = type("DELUXE PREMIUM", 2, "3360.00", "Good for 2 persons (Jun–Nov: ₱3,150.00). Breakfast not included.");
        RoomType casita = type("CASITA", 2, "4190.00", "Good for 2 persons (Jun–Nov: ₱3,969.00). Breakfast not included.");
        RoomType villa = type("VILLA", 4, "5733.00", "Good for 4 persons (Jun–Nov: ₱5,513.00). Breakfast not included.");

        // Physical Room Units
        for (String n : new String[]{"DLX-101", "DLX-102", "DLX-103"}) room(n, dlx);
        for (String n : new String[]{"SUP-201", "SUP-202"}) room(n, dlxSup);
        for (String n : new String[]{"PRM-301", "PRM-302"}) room(n, dlxPre);
        for (String n : new String[]{"CAS-401", "CAS-402"}) room(n, casita);
        for (String n : new String[]{"VIL-501", "VIL-502"}) room(n, villa);

        // Standard Resort Response Templates
        template("Overnight & Day-Use Rates", Topic.PRICING,
                "Thank you for contacting Cebu Club Fort Med Resort! Overnight rates start at ₱2,846.00 (Dec–May) / ₱2,625.00 (Jun–Nov) for Deluxe (breakfast not included). Day-Use is ₱350.00/Adult, ₱250.00/Kid (7 yrs & below), and ₱400.00/Cottage.");
        template("Extra Person & Mattress", Topic.BOOKING,
                "We can accommodate an extra person for ₱350.00 and an extra mattress for ₱200.00 per night. Please share your booking reference so we can update your stay.");
        template("Pool & Beach Hours", Topic.FACILITIES,
                "The pool and beachfront are open for Day-Use and overnight guests. Night swimming outside posted hours is restricted for safety.");
        template("Check-in and Check-out", Topic.OTHER,
                "Check-in is at 2:00 PM and check-out is at 12:00 NN. You may also reach us at 482-9050 / 427-6137 or cebuclubfortmedresort@gmail.com.");
    }

    private void user(String name, String username, String pw, Role role) {
        AppUser u = new AppUser();
        u.fullName = name;
        u.username = username;
        u.passwordHash = enc.encode(pw);
        u.role = role;
        users.save(u);
    }

    private RoomType type(String name, int cap, String rate, String desc) {
        RoomType t = new RoomType();
        t.name = name;
        t.capacity = cap;
        t.ratePerNight = new BigDecimal(rate);
        t.description = desc;
        return types.save(t);
    }

    private Room room(String number, RoomType t) {
        Room r = new Room();
        r.roomNumber = number;
        r.roomType = t;
        return rooms.save(r);
    }

    private void template(String title, Topic topic, String body) {
        ResponseTemplate t = new ResponseTemplate();
        t.title = title;
        t.topic = topic;
        t.body = body;
        templates.save(t);
    }
}
