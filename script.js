// SUPABASE CONNECTION
const SUPABASE_URL = "https://jvoqbimdpjngokkrrsim.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IQVy7Kd-kmcVDcVaP79mQw_KcjdATdV";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);


console.log("V_FILM_ART Supabase Connected!");

// ======================================
// GLOBAL DATA
// ======================================

let packages = [];
let customerGalleryPhotos = [];
let activeGalleryCategory = "All";
let calendarCurrentDate = new Date();
let calendarEntries = [];
let selectedRequestType = "booking";


// ======================================
// DISPLAY PACKAGES
// ======================================

async function displayPackages() {
    const container = document.getElementById("package-list");
    if (!container) return;

    container.textContent = "Loading packages...";

    const { data, error } = await supabaseClient
        .from("packages")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        console.error("Package loading error:", error);
        container.textContent = "Unable to load packages.";
        return;
    }

    packages = data || [];
    container.replaceChildren();

    const { data: categoryData, error: categoryError } =
        await supabaseClient
            .from("categories")
            .select("category_name")
            .eq("category_type", "package")
            .order("category_name");

    if (categoryError) {
        console.error("Category loading error:", categoryError);
        container.textContent = "Unable to load package categories.";
        return;
    }

    const categories = categoryData.map(item => item.category_name);

    categories.forEach(category => {
        const categoryPackages = packages.filter(
            item => item.category === category
        );

        if (categoryPackages.length === 0) return;

        const heading = document.createElement("h2");
        heading.textContent = category;
        heading.style.width = "100%";
        container.appendChild(heading);

        categoryPackages.forEach(item => {
            const card = document.createElement("div");
            card.className = "package-card";

            const title = document.createElement("h3");
            title.textContent = item.package_name;

            const price = document.createElement("h2");
            price.textContent =
                "₹" + Number(item.price).toLocaleString("en-IN");

            const description = document.createElement("p");
            description.textContent = item.description || "";

            const button = document.createElement("button");
            button.className = "btn";
            button.textContent = "Book This Package";

            button.addEventListener("click", () => {
                selectPackage(item.id);
            });

            card.append(title, price, description, button);
            container.appendChild(card);
        });
    });

    loadPackageOptions();
}


// ======================================
// LOAD PACKAGES INTO BOOKING FORM
// ======================================

function loadPackageOptions() {
    const select = document.getElementById("selected-package");
    if (!select) return;

    select.replaceChildren();

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Choose package";
    select.appendChild(defaultOption);

    packages.forEach(item => {
        const option = document.createElement("option");

        option.value = item.id;
        option.textContent =
            item.package_name + " - ₹" +
            Number(item.price).toLocaleString("en-IN");

        select.appendChild(option);
    });
}


// ======================================
// SELECT PACKAGE
// ======================================

function selectPackage(packageId) {
    const select = document.getElementById("selected-package");
    if (!select) return;

    select.value = String(packageId);

    document.getElementById("booking")?.scrollIntoView({
        behavior: "smooth"
    });
}


// ======================================
// BOOKING / ENQUIRY FORM MODE
// ======================================

function updateBookingFormMode(status) {
    const button = document.getElementById("booking-submit-btn");
    const packageSelect = document.getElementById("selected-package");

    if (!button) return;

    if (status === "Booked") {
        selectedRequestType = "enquiry";
        button.textContent = "Send Enquiry for Booked Date";
    } else if (status === "Unavailable") {
        selectedRequestType = "enquiry";
        button.textContent = "Enquire with Studio";
    } else {
        selectedRequestType = "booking";
        button.textContent = "Send Booking Request";
    }

    // Package selection is optional for enquiries.
    if (packageSelect) {
        packageSelect.required = selectedRequestType === "booking";
    }
}


// ======================================
// CALENDAR DATE SELECTION
// ======================================

function selectCalendarDate(date, status) {
    const dateInput = document.getElementById("booking-date");

    if (!dateInput) return;

    dateInput.value = date;
    updateBookingFormMode(status);

    document.getElementById("booking")?.scrollIntoView({
        behavior: "smooth"
    });
}


// ======================================
// INITIALIZE WEBSITE
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    displayPackages();

    // Set minimum booking date to today.
    const dateInput = document.getElementById("booking-date");

    if (dateInput) {
        const today = new Date();
        const localToday = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");

        dateInput.min = localToday;

        dateInput.addEventListener("change", () => {
            const entry = calendarEntries.find(
                item => item.event_date === dateInput.value
            );

            updateBookingFormMode(entry?.status || "Available");
        });
    }

    // ==================================
    // CUSTOMER BOOKING / ENQUIRY SUBMISSION
    // ==================================

    const bookingForm = document.getElementById("customer-booking-form");

    if (bookingForm) {
        bookingForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const submitButton =
                document.getElementById("booking-submit-btn");

            if (submitButton) submitButton.disabled = true;

            try {
                const customerName =
                    document.getElementById("customer-name").value.trim();

                const customerPhone =
                    document.getElementById("customer-phone").value.trim();

                const eventType =
                    document.getElementById("event-type").value;

                const packageId =
                    document.getElementById("selected-package").value;

                const eventDate =
                    document.getElementById("booking-date").value;

                const customerMessage =
                    document.getElementById("customer-message").value.trim();

                if (!eventDate) {
                    alert("Please select an event date.");
                    return;
                }

                // Check the latest date status from Supabase.
                const { data: dateEntry, error: dateError } =
                    await supabaseClient
                        .from("calendar_dates")
                        .select("status")
                        .eq("event_date", eventDate)
                        .maybeSingle();

                if (dateError) {
                    console.error("Date verification error:", dateError);
                    alert("Unable to verify the selected date. Please try again.");
                    return;
                }

                const latestStatus = dateEntry?.status || "Available";

                const requestType =
                    latestStatus === "Available" ? "booking" : "enquiry";

                const selectedPackage = packages.find(
                    item => String(item.id) === String(packageId)
                );
               
                const packageName = selectedPackage
                    ? selectedPackage.package_name
                    : "Not selected";

                const requestData = {
                    customer_name: customerName,
                    customer_phone: customerPhone,
                    event_type: eventType,
                    package_name: packageName,
                    event_date: eventDate,
                    customer_message: customerMessage,
                    request_type: requestType
                };

                // Save request in Supabase.
                const { error } = await supabaseClient
                    .from("bookings")
                    .insert([requestData]);

                if (error) {
                    console.error("Request submission error:", error);
                    alert("Request could not be submitted. Please try again.");
                    return;
                }

                const isEnquiry = requestType === "enquiry";

                alert(
                    isEnquiry
                        ? "Your enquiry has been submitted successfully!"
                        : "Your booking request has been submitted successfully!"
                );

                const whatsappMessage =
                    `Hello V_FILM_ART! I submitted a ${isEnquiry ? "date enquiry" : "booking request"}.\n\n` +
                    `Name: ${customerName}\n` +
                    `Phone: ${customerPhone}\n` +
                    `Event: ${eventType}\n` +
                    `Package: ${packageName}\n` +
                    `Date: ${eventDate}\n` +
                    `Request: ${requestType}\n` +
                    `Message: ${customerMessage}`;

                window.open(
                    "https://wa.me/918862022524?text=" +
                    encodeURIComponent(whatsappMessage),
                    "_blank"
                );

                bookingForm.reset();
                updateBookingFormMode("Available");

            } catch (error) {
                console.error("Submission error:", error);
                alert("Something went wrong. Please try again.");
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        });
    }

    // ==================================
    // CUSTOMER GALLERY
    // ==================================

    loadCustomerGallery();

    // ==================================
    // CUSTOMER CALENDAR
    // ==================================

    loadCalendar();

    document.getElementById("prev-month")?.addEventListener("click", () => {
        calendarCurrentDate.setMonth(
            calendarCurrentDate.getMonth() - 1
        );
        loadCalendar();
    });

    document.getElementById("next-month")?.addEventListener("click", () => {
        calendarCurrentDate.setMonth(
            calendarCurrentDate.getMonth() + 1
        );
        loadCalendar();
    });
});


// ======================================
// CUSTOMER GALLERY
// ======================================

async function loadCustomerGallery() {
    const container = document.getElementById("gallery-list");
    const filters = document.getElementById("gallery-filters");

    if (!container || !filters) return;

    const { data: photos, error } = await supabaseClient
        .from("gallery")
        .select("*")
        .order("id", { ascending: false });

    if (error) {
        console.error("Customer gallery error:", error);
        container.textContent = "Unable to load gallery.";
        return;
    }

    customerGalleryPhotos = photos || [];

    const categories = [...new Set(
        customerGalleryPhotos.map(photo => photo.category)
    )];

    filters.replaceChildren();

    function addFilter(name) {
        const button = document.createElement("button");
        button.className = "gallery-filter";
        button.textContent = name;

        if (activeGalleryCategory === name) {
            button.classList.add("active");
        }

        button.addEventListener("click", () => {
            activeGalleryCategory = name;
            displayCustomerGallery();
        });

        filters.appendChild(button);
    }

    addFilter("All");
    categories.forEach(addFilter);

    displayCustomerGallery();
}


function displayCustomerGallery() {
    const container = document.getElementById("gallery-list");
    const filters = document.getElementById("gallery-filters");

    if (!container) return;

    container.replaceChildren();

    const photos = activeGalleryCategory === "All"
        ? customerGalleryPhotos
        : customerGalleryPhotos.filter(
            photo => photo.category === activeGalleryCategory
        );

    if (filters) {
        filters.querySelectorAll("button").forEach(button => {
            button.classList.toggle(
                "active",
                button.textContent === activeGalleryCategory
            );
        });
    }

    if (photos.length === 0) {
        container.textContent = "No highlights uploaded yet.";
        return;
    }

    photos.forEach(photo => {
        const card = document.createElement("div");
        card.className = "gallery-card";

        const img = document.createElement("img");
        img.src = photo.image_url;
        img.alt = photo.title;
        img.loading = "lazy";

        const title = document.createElement("h3");
        title.textContent = photo.title;

        const category = document.createElement("p");
        category.textContent = photo.category;

        card.append(img, title, category);
        container.appendChild(card);
    });
}


// ======================================
// CUSTOMER BOOKING CALENDAR
// ======================================

async function loadCalendar() {
    const { data, error } = await supabaseClient
        .from("calendar_dates")
        .select("event_date, status");

    if (error) {
        console.error("Calendar loading error:", error);
        return;
    }

    calendarEntries = data || [];

    displayCalendar();
}


function displayCalendar() {
    const monthYear =
        document.getElementById("calendar-month-year");

    const daysContainer =
        document.getElementById("calendar-days");

    if (!monthYear || !daysContainer) return;

    const year = calendarCurrentDate.getFullYear();
    const month = calendarCurrentDate.getMonth();

    monthYear.textContent = calendarCurrentDate.toLocaleDateString(
        "en-IN",
        { month: "long", year: "numeric" }
    );

    daysContainer.replaceChildren();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement("div");
        empty.className = "calendar-day empty";
        daysContainer.appendChild(empty);
    }

    for (let day = 1; day <= totalDays; day++) {

        const date = [
            year,
            String(month + 1).padStart(2, "0"),
            String(day).padStart(2, "0")
        ].join("-");

        const cell = document.createElement("div");
        cell.className = "calendar-day";
        cell.textContent = day;
        cell.setAttribute("role", "button");
        cell.setAttribute("tabindex", "0");

        const entry = calendarEntries.find(
            item => item.event_date === date
        );

        const status = entry?.status || "Available";

        if (status === "Booked") {
            cell.classList.add("booked");
            cell.title = "Booked - Click to enquire";
        } else if (status === "Unavailable") {
            cell.classList.add("unavailable");
            cell.title = "Unavailable - Click to enquire";
        } else {
            cell.title = "Available - Click to book";
        }

        const cellDate = new Date(year, month, day);
        cellDate.setHours(0, 0, 0, 0);

        if (cellDate < today) {
            cell.classList.add("past-date");
            cell.title = "Past date";
        } else {
            cell.style.cursor = "pointer";

            cell.addEventListener("click", () => {
                selectCalendarDate(date, status);
            });

            cell.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    selectCalendarDate(date, status);
                }
            });
        }

        daysContainer.appendChild(cell);
    }
}


async function loadCustomerReviews() {
    const container = document.getElementById("customer-reviews");
    if (!container) return;

    const { data, error } = await supabaseClient
        .from("reviews")
        .select("*")
        .eq("is_approved", true)
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = "Unable to load reviews.";
        console.error(error);
        return;
    }

    container.replaceChildren();

    if (!data || data.length === 0) {
        container.textContent = "Customer reviews coming soon!";
        return;
    }

    data.forEach(review => {
        const card = document.createElement("div");
        card.className = "review-card";

        const name = document.createElement("h3");
        name.textContent = review.customer_name;

        const stars = document.createElement("p");
        stars.textContent = "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        const message = document.createElement("p");
        message.textContent = review.review_text;

        card.append(name, stars, message);
        container.appendChild(card);
    });
}

loadCustomerReviews();


async function loadCustomerPaymentQR() {
    const container = document.getElementById("customer-payment-qr");
    if (!container) return;

    const { data } = supabaseClient.storage
        .from("payment-qr")
        .getPublicUrl("studio-payment-qr");

    const img = document.createElement("img");
    img.src = data.publicUrl + "?t=" + Date.now();
    img.alt = "V_FILM_ART Payment QR";
    img.style.width = "240px";

    img.onerror = () => {
        container.textContent = "Payment QR currently unavailable.";
    };

    container.replaceChildren(img);
}

loadCustomerPaymentQR();
