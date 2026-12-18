import { useEffect, useState } from "react";
import { get, post } from "../api";
import { RESORT_IMAGES } from "../resortImages";

const DEFAULT_ROOM_TYPES = [
    {
        id: 1,
        name: "DELUXE",
        capacity: 2,
        peakRate: 2846.0,
        offPeakRate: 2625.0,
        description: "Comfortable resort room good for 2 persons. Breakfast not included.",
    },
    {
        id: 2,
        name: "DELUXE SUPERIOR",
        capacity: 2,
        peakRate: 3108.0,
        offPeakRate: 2888.0,
        description: "Upgraded superior room good for 2 persons. Breakfast not included.",
    },
    {
        id: 3,
        name: "DELUXE PREMIUM",
        capacity: 2,
        peakRate: 3360.0,
        offPeakRate: 3150.0,
        description: "Spacious premium accommodation good for 2 persons. Breakfast not included.",
    },
    {
        id: 4,
        name: "CASITA",
        capacity: 2,
        peakRate: 4190.0,
        offPeakRate: 3969.0,
        description: "Private tropical casita good for 2 persons. Breakfast not included.",
    },
    {
        id: 5,
        name: "VILLA",
        capacity: 4,
        peakRate: 5733.0,
        offPeakRate: 5513.0,
        description: "Generous resort villa good for 4 persons. Breakfast not included.",
    },
];

const AMENITIES_LIST = [
    "3 Big Adult Pools",
    "2 Kiddie Pools",
    "Private Beachfront",
    "Seaside Restaurant",
    "Pickleball Area",
    "Function / Conference Room",
    "Videoke Room",
    "Billiard Hall",
    "Marine Sanctuary",
    "Snorkeling",
    "Kayak",
];

const STAY_INCLUSIONS = [
    "Free access to beach and swimming pools",
    "Free resort-wide WiFi",
    "Free use of cottages (for overnight guests)",
    "Hot and cold shower",
    "Toiletries (bath towel, shampoo, soap, tissue)",
    "In-room Fridge & TV (Casita & Villa rooms)",
];

function PhotoSlot({ src, alt, label, className = "" }) {
    if (src) {
        return <img src={src} alt={alt} className={`resort-photo ${className}`} />;
    }
    return (
        <div className={`photo-placeholder ${className}`} role="img" aria-label={alt}>
            <span className="photo-badge">🖼 Image Slot</span>
            <strong>{label}</strong>
            <small>Set in src/resortImages.js</small>
        </div>
    );
}

export default function GuestPortal() {
    const currentMonth = new Date().getMonth() + 1;
    const isCurrentPeak = currentMonth === 12 || currentMonth <= 5;
    const [season, setSeason] = useState(isCurrentPeak ? "PEAK" : "OFFPEAK");

    const [roomTypes, setRoomTypes] = useState(DEFAULT_ROOM_TYPES);
    const [physicalRooms, setPhysicalRooms] = useState([]);
    const [bookingRoomType, setBookingRoomType] = useState(null);
    const [detailsRoomType, setDetailsRoomType] = useState(null);
    const [activeRoomPhoto, setActiveRoomPhoto] = useState(0);
    const [bookingForm, setBookingForm] = useState({
        guestName: "",
        contact: "",
        roomId: "",
        checkIn: "",
        checkOut: "",
        guests: 2,
    });
    const [inquiryForm, setInquiryForm] = useState({
        guest: "",
        contact: "",
        topic: "BOOKING",
        message: "",
    });
    const [statusMsg, setStatusMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    useEffect(() => {
        Promise.all([get("/rooms/types"), get("/rooms")])
            .then(([typesData, roomsData]) => {
                if (Array.isArray(typesData) && typesData.length) {
                    const merged = typesData.map((backendRoom) => {
                        const key = (backendRoom.name || "").toUpperCase();
                        const preset = DEFAULT_ROOM_TYPES.find((r) => r.name === key);
                        return {
                            ...preset,
                            ...backendRoom,
                            peakRate: preset?.peakRate ?? backendRoom.ratePerNight,
                            offPeakRate: preset?.offPeakRate ?? backendRoom.ratePerNight,
                        };
                    });
                    setRoomTypes(merged);
                }
                if (Array.isArray(roomsData)) {
                    setPhysicalRooms(roomsData.filter((r) => r.inService !== false));
                }
            })
            .catch(() => {

            });
    }, []);

    const getActiveRate = (room) =>
        season === "PEAK"
            ? room.peakRate ?? room.ratePerNight ?? 0
            : room.offPeakRate ?? room.ratePerNight ?? 0;

    function openBookingModal(roomType) {
        setErrorMsg("");
        const matchingRooms = physicalRooms.filter(
            (r) => (r.roomType?.name || "").toUpperCase() === (roomType.name || "").toUpperCase()
        );
        setBookingRoomType(roomType);
        setBookingForm({
            guestName: "",
            contact: "",
            roomId: matchingRooms[0]?.id ? String(matchingRooms[0].id) : "",
            checkIn: "",
            checkOut: "",
            guests: Math.min(2, roomType.capacity || 2),
        });
    }

    function prefillPackageInquiry(packageTitle, templateMessage) {
        setInquiryForm((prev) => ({
            ...prev,
            topic: "PRICING",
            message: `${packageTitle}: ${templateMessage}`,
        }));
        document.getElementById("inquire")?.scrollIntoView({ behavior: "smooth" });
    }

    async function handleBookSubmit(e) {
        e.preventDefault();
        setErrorMsg("");
        setStatusMsg("");

        try {
            if (!bookingForm.checkIn || !bookingForm.checkOut) {
                setErrorMsg("Please select both check-in and check-out dates.");
                return;
            }
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const checkInDate = new Date(`${bookingForm.checkIn}T00:00:00`);
            const checkOutDate = new Date(`${bookingForm.checkOut}T00:00:00`);
            if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime()) || checkInDate < today) {
                setErrorMsg("Check-in cannot be earlier than today.");
                return;
            }
            if (checkOutDate <= checkInDate) {
                setErrorMsg("Check-out must be at least one day after check-in.");
                return;
            }
            if (Number(bookingForm.guests) < 1 || Number(bookingForm.guests) > Number(bookingRoomType.capacity)) {
                setErrorMsg(`This room accommodates 1 to ${bookingRoomType.capacity} guests.`);
                return;
            }
            let roomsList = physicalRooms;
            if (!roomsList.length) {
                const fetched = await get("/rooms");
                if (Array.isArray(fetched)) {
                    roomsList = fetched.filter((r) => r.inService !== false);
                    setPhysicalRooms(roomsList);
                }
            }

            const matching = roomsList.filter(
                (r) => (r.roomType?.name || "").toUpperCase() === (bookingRoomType.name || "").toUpperCase()
            );
            const chosenRoomId = bookingForm.roomId ? Number(bookingForm.roomId) : matching[0]?.id;

            if (!chosenRoomId) {
                setErrorMsg(`No room unit found in database for ${bookingRoomType.name}. Please make sure Spring Boot is running and seeded.`);
                return;
            }

            const created = await post("/reservations", {
                guestName: bookingForm.guestName,
                contact: bookingForm.contact,
                roomId: chosenRoomId,
                checkIn: bookingForm.checkIn,
                checkOut: bookingForm.checkOut,
                guests: Number(bookingForm.guests),
                source: "Website",
            });

            const refText = created?.reference ? ` (Ref: ${created.reference})` : "";
            setStatusMsg(`Reservation request submitted for ${bookingRoomType.name}${refText}! Our front desk will confirm shortly.`);
            setBookingRoomType(null);
        } catch (err) {
            setErrorMsg(err.message || "Could not submit reservation. Please contact (032) 427-6137 / 482-9050.");
        }
    }

    async function handleInquirySubmit(e) {
        e.preventDefault();
        setErrorMsg("");
        setStatusMsg("");
        try {
            await post("/inquiries", {
                guest: inquiryForm.guest,
                contact: inquiryForm.contact,
                channel: "Website",
                topic: inquiryForm.topic,
                message: inquiryForm.message,
                reservationRef: null,
            });
            setStatusMsg("Your inquiry has been sent to Cebu Club Fort Med Resort.");
            setInquiryForm({ guest: "", contact: "", topic: "BOOKING", message: "" });
        } catch (err) {
            setErrorMsg(err.message || "Could not send inquiry right now.");
        }
    }

    const todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const nextCheckoutMin = bookingForm.checkIn
        ? new Date(new Date(`${bookingForm.checkIn}T00:00:00`).getTime() + 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
        : todayIso;
    const roomGallery = (room) => {
        const key = (room?.name || "").toUpperCase();
        const main = RESORT_IMAGES.rooms[key] || RESORT_IMAGES.rooms.default;
        return [
            { src: main, title: `${room?.name || "Room"} accommodation`, caption: "Room interior" },
            { src: RESORT_IMAGES.amenities.pool, title: "Swimming pools", caption: "Resort pool facilities" },
            { src: RESORT_IMAGES.amenities.beachfront, title: "Beachfront", caption: "Resort beachfront" },
            { src: RESORT_IMAGES.amenities.dining, title: "Seaside dining", caption: "Resort dining area" },
            { src: RESORT_IMAGES.amenities.conference, title: "Function space", caption: "Resort function area" },
        ].filter((item) => item.src);
    };

    const matchingModalRooms = bookingRoomType
        ? physicalRooms.filter(
            (r) => (r.roomType?.name || "").toUpperCase() === (bookingRoomType.name || "").toUpperCase()
        )
        : [];

    return (
        <div className="guest-shell">
            {/* Top Header */}
            <header className="guest-nav">
                <div className="brand">
                    {RESORT_IMAGES.logo ? (
                        <img src={RESORT_IMAGES.logo} alt="Cebu Club Fort Med Resort" className="brand-img" />
                    ) : (
                        <>
                            <span className="logo small" aria-hidden="true" />
                            <div>
                                <strong>Cebu Club Fort Med Resort</strong>
                                <small>Poblacion, Boljoon, Cebu</small>
                            </div>
                        </>
                    )}
                </div>
                <nav className="guest-links">
                    <a href="#rooms">Room Rates</a>
                    <a href="#packages">Day-Use & Conference</a>
                    <a href="#amenities">Amenities</a>
                    <a href="#inquire" className="btn-primary nav-cta">Inquire Now</a>
                </nav>
            </header>

            {statusMsg && <div className="banner success">{statusMsg}</div>}
            {errorMsg && <div className="banner error">{errorMsg}</div>}

            <section className="hero-section">
                <div className="hero-copy">
                    <span className="eyebrow">Cebu Club Fort Med Resort • Southern Cebu</span>
                    <h1>Your Coastal Escape & Group Destination by the Sea</h1>
                    <p>
                        Unwind in beachfront Casitas and Villas, enjoy 5 swimming pools, play a match at our Pickleball area, or host your next team building and seminar with our all-inclusive Conference Package.
                    </p>
                    <div className="hero-actions">
                        <a href="#rooms" className="btn-primary">Explore Rooms</a>
                        <a href="#packages" className="btn-secondary">Day-Use & Group Packages</a>
                    </div>
                    <div className="hero-highlights">
                        <span>✓ 5 Swimming Pools & Private Beach</span>
                        <span>✓ Marine Sanctuary & Pickleball</span>
                        <span>✓ Group Events (30+ Pax)</span>
                    </div>
                </div>
                <div className="hero-media">
                    <PhotoSlot
                        src={RESORT_IMAGES.heroBanner}
                        alt="Cebu Club Fort Med Resort"
                        label="Main Resort Hero Photo"
                        className="hero-slot"
                    />
                </div>
            </section>

            <section id="rooms" className="guest-section">
                <div className="section-head season-header">
                    <div>
                        <span className="section-kicker">Overnight Stays</span>
                        <h2>Room Rates & Accommodations</h2>
                        <p>All overnight stays include free beach, pool, cottage access & WiFi (<strong>Breakfast not included</strong>).</p>
                    </div>

                    <div className="season-toggle" role="group" aria-label="Season rates">
                        <button
                            type="button"
                            className={season === "PEAK" ? "season-btn active" : "season-btn"}
                            onClick={() => setSeason("PEAK")}
                        >
                            December – May
                        </button>
                        <button
                            type="button"
                            className={season === "OFFPEAK" ? "season-btn active" : "season-btn"}
                            onClick={() => setSeason("OFFPEAK")}
                        >
                            June – November
                        </button>
                    </div>
                </div>

                <div className="room-grid">
                    {roomTypes.map((room) => {
                        const key = (room.name || "").toUpperCase();
                        const imgSrc = RESORT_IMAGES.rooms[key] || RESORT_IMAGES.rooms.default;
                        const rate = getActiveRate(room);

                        return (
                            <article key={room.id || room.name} className="room-card room-card-interactive" onClick={() => { setActiveRoomPhoto(0); setDetailsRoomType(room); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveRoomPhoto(0); setDetailsRoomType(room); } }} tabIndex={0} role="button" aria-label={`View details for ${room.name}`}>
                                <PhotoSlot
                                    src={imgSrc}
                                    alt={room.name}
                                    label={`${room.name} Photo`}
                                    className="room-slot"
                                />
                                <div className="room-body">
                                    <div className="room-title-row">
                                        <h3>{room.name}</h3>
                                        <span className="price-tag">
                      ₱{Number(rate).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                                            <small> / night</small>
                    </span>
                                    </div>
                                    <p className="room-desc">{room.description}</p>
                                    <div className="room-footer">
                                        <span className="cap-badge">Good for {room.capacity} persons</span>
                                        <div className="room-card-actions" onClick={(e) => e.stopPropagation()}>
                                            <button type="button" className="btn-secondary room-details-btn" onClick={() => { setActiveRoomPhoto(0); setDetailsRoomType(room); }}>View details</button>
                                            <button type="button" className="btn-primary" onClick={() => openBookingModal(room)}>Book Now</button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>

                <div className="addon-strip">
                    <span><strong>Overnight Add-Ons:</strong></span>
                    <span>Extra Person: <strong>₱350.00</strong></span>
                    <span>•</span>
                    <span>Extra Mattress: <strong>₱200.00</strong></span>
                    <span>•</span>
                    <span>Casita & Villa include in-room <strong>Fridge & TV</strong></span>
                </div>
            </section>

            {detailsRoomType && (
                <div className="modal-backdrop room-details-backdrop" onClick={() => setDetailsRoomType(null)}>
                    <section className="room-details-modal" role="dialog" aria-modal="true" aria-labelledby="room-details-title" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="close-btn room-details-close" onClick={() => setDetailsRoomType(null)} aria-label="Close room details">✕</button>
                        <div className="room-details-gallery">
                            <img src={roomGallery(detailsRoomType)[Math.min(activeRoomPhoto, roomGallery(detailsRoomType).length - 1)]?.src} alt={roomGallery(detailsRoomType)[Math.min(activeRoomPhoto, roomGallery(detailsRoomType).length - 1)]?.title || detailsRoomType.name} className="room-details-photo" />
                            <div className="room-gallery-thumbs" aria-label="Room and resort photo gallery">
                                {roomGallery(detailsRoomType).map((photo, index) => (
                                    <button type="button" key={`${photo.src}-${index}`} className={`room-gallery-thumb ${activeRoomPhoto === index ? "active" : ""}`} onClick={() => setActiveRoomPhoto(index)} aria-label={`Show ${photo.caption}`} aria-pressed={activeRoomPhoto === index}>
                                        <img src={photo.src} alt="" /><span>{photo.caption}</span>
                                    </button>
                                ))}
                            </div>
                            <p className="room-gallery-disclaimer">Photos show the accommodation and shared resort facilities. A dedicated bathroom photo is not currently available in the project gallery; please contact the resort to confirm bathroom layout and fixtures.</p>
                        </div>
                        <div className="room-details-content">
                            <span className="section-kicker">Accommodation details</span>
                            <h2 id="room-details-title">{detailsRoomType.name}</h2>
                            <p className="room-details-description">{detailsRoomType.description || "A comfortable stay at Cebu Club Fort Med Resort."}</p>
                            <div className="room-details-facts">
                                <div><small>Capacity</small><strong>Up to {detailsRoomType.capacity} guests</strong></div>
                                <div><small>{season === "PEAK" ? "December – May" : "June – November"}</small><strong>₱{Number(getActiveRate(detailsRoomType)).toLocaleString("en-PH", { minimumFractionDigits: 2 })} <small>/ night</small></strong></div>
                                <div><small>Room units</small><strong>{physicalRooms.filter((r) => (r.roomType?.name || "").toUpperCase() === (detailsRoomType.name || "").toUpperCase()).length} in service</strong></div>
                            </div>
                            <h3>Stay inclusions</h3>
                            <ul className="room-inclusions">{STAY_INCLUSIONS.filter((item) => !item.startsWith("In-room Fridge") || ["CASITA", "VILLA"].includes((detailsRoomType.name || "").toUpperCase())).map((item) => <li key={item}>{item}</li>)}</ul>
                            <p className="room-details-note">Breakfast is not included. Extra person: ₱350.00 · Extra mattress: ₱200.00.</p>
                            <div className="room-details-actions">
                                <button type="button" className="btn-secondary" onClick={() => setDetailsRoomType(null)}>Close</button>
                                <button type="button" className="btn-primary" onClick={() => { const selected = detailsRoomType; setDetailsRoomType(null); setActiveRoomPhoto(0); openBookingModal(selected); }}>Book this room</button>
                            </div>
                        </div>
                    </section>
                </div>
            )}

            {/* Day-Use & Conference Packages */}
            <section id="packages" className="guest-section alt-bg">
                <div className="section-head">
                    <span className="section-kicker">Packages & Walk-In Rates</span>
                    <h2>Day-Use & Group Conference Packages</h2>
                    <p>Whether you are visiting for the day or planning a large company outing, reunion, or seminar.</p>
                </div>

                <div className="packages-grid">
                    {/* Card 1: Walk-in Day Use */}
                    <div className="pkg-card">
                        <div className="pkg-top">
                            <span className="pkg-tag">Walk-In</span>
                            <h3>Day-Use Entrance</h3>
                            <p className="pkg-sub">Enjoy full pool & beach access for the day.</p>
                        </div>

                        <ul className="rate-list">
                            <li><span>Adult Entrance</span><strong>₱ 350.00</strong></li>
                            <li><span>Kid (7 yrs old & below)</span><strong>₱ 250.00</strong></li>
                            <li><span>Cottage Rental</span><strong>₱ 400.00</strong></li>
                            <li><span>Pool & Beach Access</span><strong>Included</strong></li>
                            <li><span>Free WiFi</span><strong>Included</strong></li>
                        </ul>
                        <button
                            type="button"
                            className="btn-secondary full"
                            onClick={() =>
                                prefillPackageInquiry(
                                    "Day-Use Walk-In Inquiry",
                                    "Hi! We would like to inquire about Day-Use availability for [Date] for [Number] adults and [Number] kids."
                                )
                            }
                        >
                            Ask About Day-Use
                        </button>
                    </div>
                    {/* Card 2: All-In Day Use Package */}
                    <div className="pkg-card">
                        <div className="pkg-top">
                            <span className="pkg-tag">All-In Day Trip</span>
                            <h3>Day-Use Package</h3>
                            <div className="pkg-price">₱ 800 <span>/ person</span></div>
                            <p className="pkg-sub">Hassle-free day getaway with meals and cottage.</p>
                        </div>
                        <ul className="check-list">
                            <li>1 Full Lunch</li>
                            <li>1 Snack</li>
                            <li>Pool and Beach Access</li>
                            <li>Cottage Included</li>
                            <li>Free WiFi</li>
                        </ul>
                        <button
                            type="button"
                            className="btn-secondary full"
                            onClick={() =>
                                prefillPackageInquiry(
                                    "Day-Use Package (₱800/pax)",
                                    "Hi! We are interested in the ₱800/person Day-Use Package for [Number] guests on [Preferred Date]."
                                )
                            }
                        >
                            Reserve Day-Use Package
                        </button>
                    </div>

                    {/* Card 3: Conference & Group Package (Featured) */}
                    <div className="pkg-card featured">
                        <div className="pkg-top">
                            <span className="pkg-tag gold">Best for Groups • Min. 30 Persons</span>
                            <h3>Conference & Group Package</h3>
                            <div className="pkg-price">₱ 1,500 <span>/ person</span></div>
                            <p className="pkg-sub">Ideal for reunions, team building, get-togethers & seminars.</p>
                        </div>
                        <ul className="check-list">
                            <li>Overnight Room Accommodation (sharing)</li>
                            <li>3 Full Board Meals: Breakfast, Lunch & Dinner (managed buffet)</li>
                            <li>2 Snacks (AM and PM)</li>
                            <li>Free use of Function / Conference Room for 8 hours (excess ₱500/hr)</li>
                            <li>Free use of Beach, Pools, Billiard, Pickleball & Resort Amenities</li>
                        </ul>
                        <button
                            type="button"
                            className="btn-primary full"
                            onClick={() =>
                                prefillPackageInquiry(
                                    "Conference / Group Package (₱1,500/pax, Min. 30 pax)",
                                    "Hi! We would like to request a quote/reservation for the ₱1,500/person Conference Package for approximately [30+] guests on [Preferred Dates]. Event type: [Reunion / Team Building / Seminar]."
                                )
                            }
                        >
                            Request Group Quotation
                        </button>
                    </div>
                </div>
            </section>
            {/* Amenities & Stay Inclusions */}
            <section id="amenities" className="guest-section">
                <div className="section-head">
                    <span className="section-kicker">Facilities & Perks</span>
                    <h2>Resort Amenities & Stay Inclusions</h2>
                    <p>Everything waiting for you at Cebu Club Fort Med Resort.</p>
                </div>

                <div className="amenity-showcase">
                    <div className="amenity-photos">
                        <PhotoSlot src={RESORT_IMAGES.amenities.pool} alt="Resort Pools" label="3 Adult & 2 Kiddie Pools" className="am-img" />
                        <PhotoSlot src={RESORT_IMAGES.amenities.beachfront} alt="Beachfront & Marine Sanctuary" label="Beach & Marine Sanctuary" className="am-img" />
                        <PhotoSlot src={RESORT_IMAGES.amenities.dining} alt="Seaside Restaurant" label="Seaside Restaurant" className="am-img" />
                        <PhotoSlot src={RESORT_IMAGES.amenities.conference} alt="Conference & Function Room" label="Function Room & Recreation" className="am-img" />
                        <PhotoSlot src={RESORT_IMAGES.amenities.pickleball} alt="Pickleball Area" label="Pickleball Court" className="am-img" />
                        <PhotoSlot src={RESORT_IMAGES.amenities.videoke} alt="Videoke Room" label="Videoke Room" className="am-img" />
                    </div>

                    <div className="amenity-lists">
                        <div className="info-panel">
                            <h3>Resort Amenities & Recreation</h3>
                            <div className="pill-grid">
                                {AMENITIES_LIST.map((item) => (
                                    <span key={item} className="amenity-pill">✓ {item}</span>
                                ))}
                            </div>
                        </div>

                        <div className="info-panel">
                            <h3>What’s Included in Your Overnight Stay</h3>
                            <ul className="check-list compact">
                                {STAY_INCLUSIONS.map((inc) => (
                                    <li key={inc}>{inc}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>


            <section id="inquire" className="guest-section">
                <div className="inquiry-layout">
                    <div className="inquiry-info">
                        <h2>Contact & Reservations</h2>
                        <p>Reach out directly to our front desk or send an online inquiry below.</p>
                        <ul className="contact-details">
                            <li><strong>Phone:</strong> 482 - 9050 / 427 - 6137</li>
                            <li><strong>Facebook:</strong> Cebu Club Fort Med Resort</li>
                            <li><strong>Email:</strong> cebuclubfortmedresort@gmail.com</li>
                        </ul>
                        <PhotoSlot
                            src={RESORT_IMAGES.aboutResort}
                            alt="Cebu Club Fort Med Resort Grounds"
                            label="Resort Pool / Beachfront Photo"
                            className="about-slot"
                        />
                    </div>

                    <form className="card-form" onSubmit={handleInquirySubmit}>
                        <h3>Send an Inquiry</h3>
                        <label>
                            Full Name
                            <input
                                required
                                value={inquiryForm.guest}
                                onChange={(e) => setInquiryForm({ ...inquiryForm, guest: e.target.value })}
                                placeholder="Your full name"
                            />
                        </label>
                        <label>
                            Phone or Email
                            <input
                                required
                                value={inquiryForm.contact}
                                onChange={(e) => setInquiryForm({ ...inquiryForm, contact: e.target.value })}
                                placeholder="Your number or email"
                            />
                        </label>
                        <label>
                            Topic
                            <select
                                value={inquiryForm.topic}
                                onChange={(e) => setInquiryForm({ ...inquiryForm, topic: e.target.value })}
                            >
                                <option value="BOOKING">Booking</option>
                                <option value="PRICING">Pricing (Room Rates, Day-Use & Conference)</option>
                                <option value="PAYMENT">Payment</option>
                                <option value="CANCELLATION">Cancellation / Rebooking</option>
                                <option value="FACILITIES">Facilities (Pools, Pickleball & Amenities)</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </label>
                        <label>
                            Message
                            <textarea
                                rows="4"
                                required
                                value={inquiryForm.message}
                                onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                                placeholder="Let us know your preferred dates, room type, or number of guests..."
                            />
                        </label>
                        <button type="submit" className="btn-primary full">Submit Inquiry</button>
                    </form>
                </div>
            </section>

            {bookingRoomType && (
                <div className="modal-backdrop" onClick={() => setBookingRoomType(null)}>
                    <form className="modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleBookSubmit}>
                        <div className="modal-head">
                            <h3>Book {bookingRoomType.name}</h3>
                            <button type="button" className="close-btn" onClick={() => setBookingRoomType(null)}>✕</button>
                        </div>
                        <p className="muted">
                            {season === "PEAK" ? "Dec – May Rate" : "Jun – Nov Rate"}: ₱
                            {Number(getActiveRate(bookingRoomType)).toLocaleString("en-PH", { minimumFractionDigits: 2 })} / night
                            (Good for {bookingRoomType.capacity} persons • Breakfast not included)
                        </p>

                        {errorMsg && <div className="banner error">{errorMsg}</div>}

                        <div className="form-grid">
                            <label>
                                Guest Full Name
                                <input
                                    required
                                    value={bookingForm.guestName}
                                    onChange={(e) => setBookingForm({ ...bookingForm, guestName: e.target.value })}
                                />
                            </label>
                            <label>
                                Phone, Viber, or Email
                                <input
                                    required
                                    placeholder="Your number or email"
                                    value={bookingForm.contact}
                                    onChange={(e) => setBookingForm({ ...bookingForm, contact: e.target.value })}
                                />
                            </label>
                            {matchingModalRooms.length > 0 && (
                                <label>
                                    Room Unit
                                    <select
                                        value={bookingForm.roomId}
                                        onChange={(e) => setBookingForm({ ...bookingForm, roomId: e.target.value })}
                                    >
                                        {matchingModalRooms.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.roomNumber} ({bookingRoomType.name})
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            <label>
                                Number of Guests (Max {bookingRoomType.capacity})
                                <input
                                    type="number"
                                    min="1"
                                    max={bookingRoomType.capacity || 4}
                                    required
                                    value={bookingForm.guests}
                                    onChange={(e) => setBookingForm({ ...bookingForm, guests: Number(e.target.value) })}
                                />
                            </label>
                            <label>
                                Check-In Date
                                <input
                                    type="date"
                                    required
                                    min={todayIso}
                                    value={bookingForm.checkIn}
                                    onChange={(e) => setBookingForm({ ...bookingForm, checkIn: e.target.value, checkOut: bookingForm.checkOut && bookingForm.checkOut > e.target.value ? bookingForm.checkOut : "" })}
                                />
                            </label>
                            <label>
                                Check-Out Date
                                <input
                                    type="date"
                                    required
                                    min={nextCheckoutMin}
                                    value={bookingForm.checkOut}
                                    onChange={(e) => setBookingForm({ ...bookingForm, checkOut: e.target.value })}
                                />
                            </label>
                        </div>

                        <div className="modal-actions">
                            <button type="button" className="btn-secondary" onClick={() => setBookingRoomType(null)}>Cancel</button>
                            <button type="submit" className="btn-primary" disabled={!bookingForm.checkIn || !bookingForm.checkOut || bookingForm.checkOut <= bookingForm.checkIn || bookingForm.checkIn < todayIso}>Confirm Booking Request</button>
                        </div>
                    </form>
                </div>
            )}


            <footer className="guest-footer">
                <div>
                    <strong>Cebu Club Fort Med Resort</strong>
                    <div>Phone: 482 - 9050 / 427 - 6137 • Email: cebuclubfortmedresort@gmail.com</div>
                </div>
                <span>Facebook: Cebu Club Fort Med Resort</span>
            </footer>
        </div>
    );
}
