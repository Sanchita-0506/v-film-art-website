
async function loadAdminBookings() {
    const container = document.getElementById("admin-bookings");
    if (!container) return;

    container.textContent = "Loading customer requests...";

    const { data: bookings, error } = await supabaseClient
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Bookings loading error:", error);
        container.textContent = "Unable to load customer requests.";
        return;
    }

    const allRequests = bookings || [];

    // Separate bookings and enquiries.
    const actualBookings = allRequests.filter(
        item => item.request_type !== "enquiry"
    );

    const enquiries = allRequests.filter(
        item => item.request_type === "enquiry"
    );

    const today = new Date().toLocaleDateString("en-CA");

    const upcoming = actualBookings.filter(
        item => item.event_date >= today &&
                item.booking_status !== "Cancelled"
    );

    const pending = actualBookings.filter(
        item => item.payment_status === "Pending"
    );

    // Dashboard statistics.
    document.getElementById("total-bookings").textContent =
        actualBookings.length;

    document.getElementById("upcoming-events").textContent =
        upcoming.length;

    document.getElementById("pending-payments").textContent =
        pending.length;

    container.replaceChildren();
    const searchInput = document.getElementById("booking-search");

const searchTerm = searchInput
    ? searchInput.value.toLowerCase().trim()
    : "";

const filteredBookings = allRequests.filter(item => {
    return (
        String(item.customer_name || "").toLowerCase().includes(searchTerm) ||
        String(item.customer_phone || "").toLowerCase().includes(searchTerm) ||
        String(item.event_date || "").toLowerCase().includes(searchTerm)
    );
});

const filteredActualBookings = filteredBookings.filter(
    item => item.request_type !== "enquiry"
);

const filteredEnquiries = filteredBookings.filter(
    item => item.request_type === "enquiry"
);

    // Helper to create section headings.
    function addHeading(text) {
        const heading = document.createElement("h2");
        heading.textContent = text;
        container.appendChild(heading);
    }

    // Helper to display customer details.
    function addDetails(card, booking) {
        const fields = [
            "Customer: " + booking.customer_name,
            "Phone: " + booking.customer_phone,
            "Event: " + booking.event_type,
            "Package: " + (booking.package_name || "Not selected"),
            "Date: " + booking.event_date,
            "Message: " + (booking.customer_message || "None")
        ];

        fields.forEach(field => {
            const p = document.createElement("p");
            p.textContent = field;
            card.appendChild(p);
        });
    }

    // ==================================
    // BOOKING REQUESTS
    // ==================================

    addHeading("Booking Requests");

    if (actualBookings.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No booking requests yet.";
        container.appendChild(message);
    }

    filteredActualBookings.forEach(booking => {
        const card = document.createElement("div");
        card.className = "admin-card";

        const heading = document.createElement("h3");
        heading.textContent = "Booking Request";
        card.appendChild(heading);

        addDetails(card, booking);

        // Booking status.
        const bookingLabel = document.createElement("label");
        bookingLabel.textContent = "Booking Status: ";

        const bookingSelect = document.createElement("select");

        ["Pending", "Confirmed", "Cancelled"].forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            bookingSelect.appendChild(option);
        });

        bookingSelect.value = booking.booking_status || "Pending";
        bookingLabel.appendChild(bookingSelect);
        card.appendChild(bookingLabel);

        // Payment status.
        const paymentLabel = document.createElement("label");
        paymentLabel.textContent = "Payment Status: ";

        const paymentSelect = document.createElement("select");

        ["Pending", "Partially Paid", "Paid"].forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            paymentSelect.appendChild(option);
        });

        paymentSelect.value = booking.payment_status || "Pending";
        paymentLabel.appendChild(paymentSelect);
        card.appendChild(paymentLabel);

        // Save changes.
        const saveButton = document.createElement("button");
        saveButton.textContent = "Save Changes";

        saveButton.addEventListener("click", async () => {
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";

            const { error } = await supabaseClient
                .from("bookings")
                .update({
                    booking_status: bookingSelect.value,
                    payment_status: paymentSelect.value
                })
                .eq("id", booking.id);

            if (error) {
                console.error("Booking update error:", error);
                alert("Could not update booking.");
                saveButton.disabled = false;
                saveButton.textContent = "Save Changes";
                return;
            }

            alert("Booking updated successfully!");
            await loadAdminBookings();

        });

       card.appendChild(saveButton);

const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete Booking";
deleteButton.style.backgroundColor = "#dc2626";
deleteButton.style.color = "white";

deleteButton.addEventListener("click", async () => {
    if (!confirm("Are you sure you want to delete this booking?")) {
        return;
    }

    deleteButton.disabled = true;
    deleteButton.textContent = "Deleting...";

    const { error } = await supabaseClient
        .from("bookings")
        .delete()
        .eq("id", booking.id);

    if (error) {
        console.error(error);
        alert("Could not delete booking.");
        deleteButton.disabled = false;
        deleteButton.textContent = "Delete Booking";
        return;
    }

    alert("Booking deleted successfully!");
    await loadAdminBookings();
});

card.appendChild(deleteButton);
container.appendChild(card);
    });

    // ==================================
    // DATE ENQUIRIES
    // ==================================

    addHeading("Date Enquiries");

    if (enquiries.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No date enquiries yet.";
        container.appendChild(message);
    }

    filteredEnquiries.forEach(enquiry => {
        const card = document.createElement("div");
        card.className = "admin-card";

        const heading = document.createElement("h3");
        heading.textContent = "Date Enquiry";
        card.appendChild(heading);

        addDetails(card, enquiry);

        // Contact customer through WhatsApp.
        const contactButton = document.createElement("button");
        contactButton.textContent = "Contact Customer on WhatsApp";

        contactButton.addEventListener("click", () => {
            const phone = String(enquiry.customer_phone)
                .replace(/\D/g, "");

            if (!phone) {
                alert("Customer phone number is unavailable.");
                return;
            }

            const message =
                `Hello ${enquiry.customer_name}, thank you for contacting V_FILM_ART regarding ${enquiry.event_date}. Please let us know how we can help you.`;

            window.open(
                "https://wa.me/" + phone +
                "?text=" + encodeURIComponent(message),
                "_blank"
            );
        });

        card.appendChild(contactButton);
        container.appendChild(card);
    });
}


// VERIFY ADMIN AND LOAD BOOKINGS
async function checkAdminAccess() {
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.href = "admin.html";
        return;
    }

    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

    if (adminError || !admin) {
        await supabaseClient.auth.signOut();
        window.location.href = "admin.html";
        return;
    }

    console.log("Admin verified:", user.email);

await loadAdminBookings();
await loadAdminReviews();
}

// LOGOUT
document.getElementById("logout-btn").addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
    window.location.href = "admin.html";
});

checkAdminAccess();
// PACKAGE MANAGEMENT

window.loadAdminPackages = async function () {
    const container = document.getElementById("package-list-admin");
    if (!container) return;

    container.textContent = "Loading packages...";

    const { data: packages, error } = await supabaseClient
        .from("packages")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        console.error(error);
        container.textContent = "Unable to load packages.";
        return;
    }

    container.replaceChildren();

    packages.forEach(pkg => {
        const card = document.createElement("div");
        card.className = "admin-card";

        const details = document.createElement("p");
        details.textContent = `${pkg.category} | ${pkg.package_name} | ₹${pkg.price}`;
        card.appendChild(details);

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            document.getElementById("package-id").value = pkg.id;
            document.getElementById("package-category").value = pkg.category;
            document.getElementById("package-name").value = pkg.package_name;
            document.getElementById("package-price").value = pkg.price;
            document.getElementById("package-description").value = pkg.description || "";

            document.getElementById("package-form").scrollIntoView({
                behavior: "smooth"
            });
        });

        card.appendChild(editButton);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {
            if (!confirm(`Delete ${pkg.package_name}?`)) return;

            const { error } = await supabaseClient
                .from("packages")
                .delete()
                .eq("id", pkg.id);

            if (error) {
                alert("Could not delete package.");
                console.error(error);
                return;
            }

            alert("Package deleted successfully!");
            await window.loadAdminPackages();
        });

        card.appendChild(deleteButton);
        container.appendChild(card);
    });
}

// Save or update package
const packageForm = document.getElementById("package-form");

if (packageForm) {
    packageForm.addEventListener("submit", async event => {
        event.preventDefault();

        const id = document.getElementById("package-id").value;

        const packageData = {
            category: document.getElementById("package-category").value,
            package_name: document.getElementById("package-name").value.trim(),
            price: Number(document.getElementById("package-price").value),
            description: document.getElementById("package-description").value.trim()
        };

        let result;

        if (id) {
            result = await supabaseClient
                .from("packages")
                .update(packageData)
                .eq("id", id);
        } else {
            result = await supabaseClient
                .from("packages")
                .insert([packageData]);
        }

        if (result.error) {
            console.error(result.error);
            alert("Could not save package.");
            return;
        }

        alert("Package saved successfully!");
        packageForm.reset();
        document.getElementById("package-id").value = "";

       await window.loadAdminPackages();
    });
};
// LOAD ADMIN PACKAGES
window.loadAdminPackages();
// Cancel editing
const cancelPackageEdit = document.getElementById("cancel-package-edit");

if (cancelPackageEdit) {
    cancelPackageEdit.addEventListener("click", () => {
        packageForm.reset();
        document.getElementById("package-id").value = "";
    });
}
    
// PACKAGE CATEGORY MANAGEMENT

async function loadPackageCategories() {
    const { data, error } = await supabaseClient
        .from("categories")
        .select("*")
        .eq("category_type", "package")
        .order("category_name");

    const dropdown = document.getElementById("package-category");
    const list = document.getElementById("package-category-list");

    if (error) {
        console.error(error);
        if (list) list.textContent = "Unable to load categories.";
        return;
    }

    if (dropdown) {
        dropdown.replaceChildren();
        dropdown.add(new Option("Select Category", ""));

        data.forEach(category => {
            dropdown.add(new Option(
                category.category_name,
                category.category_name
            ));
        });
    }

    if (list) {
        list.replaceChildren();

        data.forEach(category => {
            const row = document.createElement("div");
            row.className = "admin-card";

            const name = document.createElement("span");
            name.textContent = category.category_name;

            const edit = document.createElement("button");
            edit.textContent = "Rename";

            edit.addEventListener("click", async () => {
                const newName = prompt(
                    "Enter new category name:",
                    category.category_name
                );

                if (!newName || !newName.trim()) return;

                const cleanName = newName.trim();

                const { error: categoryError } = await supabaseClient
                    .from("categories")
                    .update({ category_name: cleanName })
                    .eq("id", category.id);

                if (categoryError) {
                    alert("Could not rename category. It may already exist.");
                    console.error(categoryError);
                    return;
                }

                const { error: packageError } = await supabaseClient
                    .from("packages")
                    .update({ category: cleanName })
                    .eq("category", category.category_name);

                if (packageError) {
                    alert("Category renamed, but package records need checking.");
                    console.error(packageError);
                }

                await loadPackageCategories();
               await window.loadAdminPackages();
            });

            const remove = document.createElement("button");
            remove.textContent = "Delete";

            remove.addEventListener("click", async () => {
                const { count, error: countError } = await supabaseClient
                    .from("packages")
                    .select("*", { count: "exact", head: true })
                    .eq("category", category.category_name);

                if (countError) {
                    alert("Could not check category usage.");
                    console.error(countError);
                    return;
                }

                if (count > 0) {
                    alert("This category contains packages. Move or delete those packages first.");
                    return;
                }

                if (!confirm("Delete this package category?")) return;

                const { error } = await supabaseClient
                    .from("categories")
                    .delete()
                    .eq("id", category.id);

                if (error) {
                    alert("Could not delete category.");
                    console.error(error);
                    return;
                }

                await loadPackageCategories();
            });

            row.append(name, edit, remove);
            list.appendChild(row);
        });
    }
}

document.getElementById("add-package-category")
    ?.addEventListener("click", async () => {
        const input = document.getElementById("new-package-category");
        const name = input.value.trim();

        if (!name) {
            alert("Enter a category name.");
            return;
        }

        const { error } = await supabaseClient
            .from("categories")
            .insert([{
                category_name: name,
                category_type: "package"
            }]);

        if (error) {
            alert(error.code === "23505"
                ? "Category already exists."
                : "Could not add category.");
            console.error(error);
            return;
        }

        input.value = "";
        await loadPackageCategories();
    });

loadPackageCategories();

// Load packages when admin dashboard opens
window.loadAdminPackages();
// GALLERY MANAGEMENT

async function loadAdminGallery() {
    const container = document.getElementById("admin-gallery");
    if (!container) return;

    container.textContent = "Loading gallery...";

    const { data: photos, error } = await supabaseClient
        .from("gallery")
        .select("*")
        .order("id", { ascending: false });

    if (error) {
        console.error("Gallery loading error:", error);
        container.textContent = "Unable to load gallery.";
        return;
    }

    container.replaceChildren();

    if (!photos || photos.length === 0) {
        container.textContent = "No photos uploaded yet.";
        return;
    }

    photos.forEach(photo => {
        const card = document.createElement("div");
        card.className = "admin-card";

        const title = document.createElement("p");
        title.textContent = photo.title + " - " + photo.category;

        const img = document.createElement("img");
        img.src = photo.image_url;
        img.alt = photo.title;
        img.style.width = "180px";

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {
            if (!confirm("Delete this gallery photo?")) return;

            const { error: storageError } = await supabaseClient
                .storage
                .from("studio-gallery")
                .remove([photo.file_path]);

            if (storageError) {
                alert("Could not delete photo.");
                console.error(storageError);
                return;
            }

            const { error: dbError } = await supabaseClient
                .from("gallery")
                .delete()
                .eq("id", photo.id);

            if (dbError) {
                alert("Photo file deleted, but its record could not be deleted.");
                console.error(dbError);
                return;
            }

            alert("Photo deleted successfully!");
            await loadAdminGallery();
        });

        card.appendChild(title);
        card.appendChild(img);
        card.appendChild(deleteButton);

        container.appendChild(card);
    });
}

// Upload multiple gallery photos
const galleryForm = document.getElementById("gallery-form");

if (galleryForm) {
    galleryForm.addEventListener("submit", async event => {
        event.preventDefault();

        const category = document.getElementById("gallery-category").value;
        const title = document.getElementById("gallery-title").value.trim();
        const files = Array.from(
            document.getElementById("gallery-file").files
        );

        if (files.length === 0) {
            alert("Please select at least one photo.");
            return;
        }

        const uploadedPaths = [];
        const galleryRecords = [];

        try {
            for (const file of files) {
                const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
                const filePath = `${crypto.randomUUID()}-${safeName}`;

                const { error: uploadError } = await supabaseClient
                    .storage
                    .from("studio-gallery")
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                uploadedPaths.push(filePath);

                const { data: urlData } = supabaseClient
                    .storage
                    .from("studio-gallery")
                    .getPublicUrl(filePath);

                galleryRecords.push({
                    category,
                    title: title,
                    image_url: urlData.publicUrl,
                    file_path: filePath
                });
            }

            const { error: insertError } = await supabaseClient
                .from("gallery")
                .insert(galleryRecords);

            if (insertError) throw insertError;

            alert(`${files.length} photo(s) uploaded successfully!`);
            galleryForm.reset();
            await loadAdminGallery();

        } catch (error) {
            console.error("Gallery upload error:", error);

            if (uploadedPaths.length > 0) {
                await supabaseClient
                    .storage
                    .from("studio-gallery")
                    .remove(uploadedPaths);
            }

            alert("Photo upload failed. Please check the console for details.");
        }
    });
}
// GALLERY CATEGORY MANAGEMENT
   
async function loadGalleryCategories() {
    const { data, error } = await supabaseClient
        .from("categories")
        .select("*")
        .eq("category_type", "gallery")
        .order("category_name");

    const dropdown = document.getElementById("gallery-category");
    const list = document.getElementById("gallery-category-list");

    if (error) {
        console.error(error);
        if (list) list.textContent = "Unable to load categories.";
        return;
    }

    if (dropdown) {
        dropdown.replaceChildren();
        dropdown.add(new Option("Select Category", ""));

        data.forEach(category => {
            dropdown.add(new Option(
                category.category_name,
                category.category_name
            ));
        });
    }

    if (list) {
        list.replaceChildren();

        data.forEach(category => {
            const row = document.createElement("div");
            row.className = "admin-card";

            const name = document.createElement("span");
            name.textContent = category.category_name;

            const edit = document.createElement("button");
            edit.textContent = "Rename";

            edit.addEventListener("click", async () => {
                const newName = prompt(
                    "Enter new category name:",
                    category.category_name
                );

                if (!newName || !newName.trim()) return;

                const cleanName = newName.trim();

                const { error } = await supabaseClient
                    .from("categories")
                    .update({ category_name: cleanName })
                    .eq("id", category.id);

                if (error) {
                    alert("Could not rename category.");
                    console.error(error);
                    return;
                }

                // Update existing gallery records too.
                const { error: photoError } = await supabaseClient
                    .from("gallery")
                    .update({ category: cleanName })
                    .eq("category", category.category_name);

                if (photoError) {
                    alert("Category renamed, but some photo records need updating.");
                    console.error(photoError);
                }

                await loadGalleryCategories();
                await loadAdminGallery();
            });

            const remove = document.createElement("button");
            remove.textContent = "Delete";

            remove.addEventListener("click", async () => {
                const { count, error: countError } = await supabaseClient
                    .from("gallery")
                    .select("*", { count: "exact", head: true })
                    .eq("category", category.category_name);

                if (countError) {
                    alert("Could not check category usage.");
                    console.error(countError);
                    return;
                }

                if (count > 0) {
                    alert("This category has photos. Move or remove those photos before deleting it.");
                    return;
                }

                if (!confirm("Delete this gallery category?")) return;

                const { error } = await supabaseClient
                    .from("categories")
                    .delete()
                    .eq("id", category.id);

                if (error) {
                    alert("Could not delete category.");
                    console.error(error);
                    return;
                }

                await loadGalleryCategories();
            });

            row.append(name, edit, remove);
            list.appendChild(row);
        });
    }
}

document.getElementById("add-gallery-category")
    ?.addEventListener("click", async () => {
        const input = document.getElementById("new-gallery-category");
        const name = input.value.trim();

        if (!name) {
            alert("Enter a category name.");
            return;
        }

        const { error } = await supabaseClient
            .from("categories")
            .insert([{
                category_name: name,
                category_type: "gallery"
            }]);

        if (error) {
            alert(error.code === "23505"
                ? "Category already exists."
                : "Could not add category.");
            return;
        }

        input.value = "";
        await loadGalleryCategories();
    });

loadGalleryCategories();

loadAdminGallery()


// ADMIN CALENDAR MANAGEMENT

async function loadAdminCalendar() {
    const container = document.getElementById("admin-calendar-list");
    if (!container) return;

    container.textContent = "Loading calendar dates...";

    const { data, error } = await supabaseClient
        .from("calendar_dates")
        .select("*")
        .order("event_date", { ascending: true });

    if (error) {
        console.error("Admin calendar error:", error);
        container.textContent = "Unable to load calendar dates.";
        return;
    }

    container.replaceChildren();

    if (!data || data.length === 0) {
        container.textContent = "No dates have been blocked yet.";
        return;
    }

    data.forEach(item => {
        const card = document.createElement("div");
        card.className = "admin-card";

        const details = document.createElement("p");
        details.textContent =
            `${item.event_date} | ${item.status} | ${item.source}`;
        card.appendChild(details);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Release Date";

        deleteButton.addEventListener("click", async () => {
            if (!confirm(`Release ${item.event_date}?`)) return;

            if (item.source === "booking") {
                alert("This date belongs to a confirmed booking. Cancel or change that booking first.");
                return;
            }

            const { error } = await supabaseClient
                .from("calendar_dates")
                .delete()
                .eq("id", item.id);

            if (error) {
                console.error(error);
                alert("Could not release date.");
                return;
            }

            alert("Date released successfully!");
            await loadAdminCalendar();
        });

        card.appendChild(deleteButton);
        container.appendChild(card);
    });
}

const calendarAdminForm = document.getElementById("calendar-admin-form");

if (calendarAdminForm) {
    calendarAdminForm.addEventListener("submit", async event => {
        event.preventDefault();

        const date = document.getElementById("admin-calendar-date").value;
        const status = document.getElementById("admin-calendar-status").value;

        const { error } = await supabaseClient
            .from("calendar_dates")
            .upsert({
                event_date: date,
                status: status,
                source: "admin",
                booking_id: null
            }, {
                onConflict: "event_date"
            });

        if (error) {
            console.error(error);
            alert("Could not save date. Check whether it has a confirmed booking.");
            return;
        }

        alert("Calendar date saved successfully!");
        calendarAdminForm.reset();
        await loadAdminCalendar();
    });
}

loadAdminCalendar();

document.addEventListener("input", function(event) {
    if (event.target.id === "booking-search") {
        loadAdminBookings();
        loadAdminReviews();
    }
});

async function loadAdminReviews() {
console.log("Admin reviews function started");
    const container = document.getElementById("admin-reviews");
    if (!container) return;

    const { data, error } = await supabaseClient
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        container.textContent = "Unable to load reviews.";
        return;
    }

    container.replaceChildren();

    if (!data || data.length === 0) {
        container.textContent = "No customer reviews yet.";
        return;
    }

    data.forEach(review => {
        const card = document.createElement("div");
        card.className = "admin-card";

        const name = document.createElement("h3");
        name.textContent = review.customer_name;

        const stars = document.createElement("p");
        stars.textContent = "Rating: " + "★".repeat(review.rating);

        const message = document.createElement("p");
        message.textContent = review.review_text;

        const status = document.createElement("p");
        status.textContent = review.is_approved
            ? "Status: Approved"
            : "Status: Pending Approval";

        const approveButton = document.createElement("button");
        approveButton.textContent = review.is_approved
            ? "Unapprove"
            : "Approve";

        approveButton.addEventListener("click", async () => {
            const { error } = await supabaseClient
                .from("reviews")
                .update({ is_approved: !review.is_approved })
                .eq("id", review.id);

            if (error) {
                alert("Could not update review.");
                return;
            }

            await loadAdminReviews();
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete Review";

        deleteButton.addEventListener("click", async () => {
            if (!confirm("Delete this review permanently?")) return;

            const { error } = await supabaseClient
                .from("reviews")
                .delete()
                .eq("id", review.id);

            if (error) {
                alert("Could not delete review.");
                return;
            }

            await loadAdminReviews();
        });

        card.append(name, stars, message, status,
                    approveButton, deleteButton);

        container.appendChild(card);
    });
}


async function loadAdminQR() {
    const container = document.getElementById("admin-qr-preview");
    if (!container) return;

    const { data } = supabaseClient.storage
        .from("payment-qr")
        .getPublicUrl("studio-payment-qr");

    const img = document.createElement("img");
    img.src = data.publicUrl + "?t=" + Date.now();
    img.alt = "Studio Payment QR";
    img.style.width = "220px";

    img.onerror = () => {
        container.textContent = "No QR uploaded yet.";
    };

    container.replaceChildren(img);
}

const qrForm = document.getElementById("qr-upload-form");

if (qrForm) {
    qrForm.addEventListener("submit", async event => {
        event.preventDefault();

        const file = document.getElementById("qr-file").files[0];

        if (!file) return;

        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
            alert("Please select a PNG, JPG or WEBP image.");
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("Image must be smaller than 2 MB.");
            return;
        }

        const { error } = await supabaseClient.storage
            .from("payment-qr")
            .upload("studio-payment-qr", file, {
                upsert: true,
                contentType: file.type
            });

        if (error) {
            console.error(error);
            alert("QR upload failed.");
            return;
        }

        alert("Payment QR uploaded successfully!");
        qrForm.reset();
        await loadAdminQR();
    });
}

loadAdminQR();
