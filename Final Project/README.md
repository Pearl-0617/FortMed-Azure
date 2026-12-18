# FortMed Azure

Reservation and guest-management system for Cebu Club Fort Med Resort. The project contains a React 18 + Vite frontend, Spring Boot 3.2.5 API, and MySQL 8 database reference.

## Project structure

```text
FortMed-Azure/
├── backend/       Spring Boot API (Java 17, Maven)
├── frontend/      React 18 + Vite application
├── database/      SQL schema/reference
├── README.md
└── IMPROVEMENTS.md
```

## Requirements

- MySQL Server 8.x running locally (default port 3306)
- Java 17 or newer (Java 21 is supported)
- Maven 3.6+ (or open `backend/pom.xml` in IntelliJ IDEA and use its Maven integration)
- Node.js 18+ and npm

## 1. Database

Create the database if it does not already exist:

```sql
CREATE DATABASE IF NOT EXISTS fortmed_azure;
```

The backend connects to `localhost:3306/fortmed_azure` by default. Existing tables/data are not dropped by the application. Hibernate uses `ddl-auto=update`; back up your database before schema changes. The `availability_records.start_date` and `end_date` fields are nullable during additive migration so existing rows do not force MySQL to invent invalid zero dates. New availability entries should always be created with valid dates through the application.

## 2. Configure database credentials (PowerShell)

Open a PowerShell terminal in the `backend` folder and set your local MySQL credentials (do not commit real passwords):

```powershell
$env:DB_USER="root"
$env:DB_PASSWORD="YOUR_MYSQL_PASSWORD"
```

Optional connection override:

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/fortmed_azure?serverTimezone=Asia/Manila"
```

For IntelliJ IDEA, add `DB_USER`, `DB_PASSWORD`, and optionally `DB_URL` as separate environment variables in the Run Configuration for `FortmedAzureApplication`. Do not append credentials to `DB_URL`.

## 3. Start the backend

From the `backend` directory:

```powershell
mvn spring-boot:run
```

Or run `com.fortmed.azure.FortmedAzureApplication` from IntelliJ IDEA. The API is at `http://localhost:8080`. A successful startup log includes `Tomcat started on port 8080` and a completed Hikari connection pool.

## 4. Start the frontend

Open a second PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

If PowerShell blocks `npm.ps1`, use `npm.cmd install` and `npm.cmd run dev`. Open `http://localhost:5173`. The frontend API base is configured in `frontend/.env` as `VITE_API_URL=http://localhost:8080/api`; use `.env.example` as the template.

## Login and account recovery

- Sign-in uses the **username**, not the email address.
- Passwords are stored as BCrypt hashes (strength 12).
- Roles are `ADMINISTRATOR` and `STAFF`; inactive accounts cannot sign in.
- The optional first-run seeder is disabled by default. It only creates the demo administrator `admin` / `admin123` and sample resort records when the `users` table is empty. It does not create a sample staff account. Never enable it on a database that already contains users or resort data.

### Safely reset an existing administrator password

If `admin / admin123` does not work, the project includes an opt-in reset runner. It changes only the selected account's password hash; it does not delete users, reservations, or other records. Choose a new private password and set it only in your local terminal. From the backend folder:

```powershell
$env:DB_USER="root"
$env:DB_PASSWORD="YOUR_MYSQL_PASSWORD"
$env:ADMIN_RESET_PASSWORD="YOUR_NEW_PRIVATE_PASSWORD"
$env:FORTMED_ADMIN_RESET_ENABLED="true"
mvn spring-boot:run
```

Wait for `password reset completed` in the backend console. Then stop the backend and immediately disable the reset runner:

```powershell
$env:FORTMED_ADMIN_RESET_ENABLED="false"
Remove-Item Env:ADMIN_RESET_PASSWORD
mvn spring-boot:run
```

If you launch from IntelliJ, add `ADMIN_RESET_PASSWORD` and `FORTMED_ADMIN_RESET_ENABLED=true` as separate environment variables for one startup only, then remove them and restart. Do not put a real password in source code, SQL scripts, screenshots, or Git.

## Screens and permissions

| Screen | Access |
|---|---|
| Sign in / sign out | Everyone |
| Overview | Staff and administrator |
| Reservations | Staff and administrator |
| Rooms and availability | Staff and administrator |
| Guest inquiries and response templates | Staff and administrator |
| Payments | Staff and administrator; refund actions are admin-controlled |
| Cancellations / rebookings | Staff can record; administrator approves |
| Reports, staff accounts, activity log | Administrator |

## Current application safeguards and UI improvements

- Reservation and rebooking dates are validated in both the browser and backend: check-in cannot be in the past and check-out must be after check-in.
- Room overlap checks and room locking protect against duplicate bookings.
- Bulk room-unavailability updates are transactional.
- Inquiry status transitions require notes for resolving/reopening and reject stale edits.
- Only verified payments count as paid; verification requires a transaction reference and note.
- The final active administrator cannot be deactivated or demoted.
- A room with an upcoming booking cannot be taken out of service.
- Business changes and their activity log entries are saved transactionally.
- Guest room details include a selectable image gallery using supplied project assets. The UI explicitly identifies the missing dedicated bathroom photo rather than substituting an inaccurate image.

## Before production

- Replace the sample cancellation/refund policy with the resort's approved policy.
- Use HTTPS; HTTP Basic credentials are not encrypted over plain HTTP.
- Rotate any database password that has appeared in old archives or shared logs.
- Set `fortmed.seed.enabled=false` and `fortmed.admin.reset.enabled=false`. Create individual staff accounts with unique passwords.
- Configure `FORTMED_CORS_ORIGINS` for the real frontend origin.
- Back up MySQL before migrations and test restores.
- Agoda/Booking.com channel sync, automated messaging, and online payment gateway integration remain out of scope.

## MySQL Workbench

Use **Database → Reverse Engineer** and select the `fortmed_azure` schema to view the existing tables and relationships.
