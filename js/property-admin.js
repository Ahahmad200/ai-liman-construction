
import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL =
    "https://ospcafhxywbwhjgvnoxq.supabase.co";

const SUPABASE_ANON_KEY =
    "sb_publishable_7wjYcysMxhqjMOQu_gptKw_VqEXJY_U";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// ELEMENTS

const propertyList =
    document.getElementById("propertyList");

const logoutButton =
    document.getElementById("logoutButton");

const propertyForm =
    document.getElementById("propertyForm");

const adminMessage =
    document.getElementById("adminMessage");

const propertyImages =
    document.getElementById("propertyImages");

const imagePreview =
    document.getElementById("imagePreview");

const imageCount =
    document.getElementById("imageCount");

const formHeading =
    document.getElementById("formHeading");

const cancelEditButton =
    document.getElementById("cancelEditButton");

let editingPropertyId = null;
let existingImageUrls = [];
let previewObjectUrls = [];


// ================================
// IMAGE PREVIEW
// ================================

function clearPreviewObjectUrls() {

    previewObjectUrls.forEach(function(url) {
        URL.revokeObjectURL(url);
    });

    previewObjectUrls = [];
}


function renderImagePreview() {

    clearPreviewObjectUrls();

    imagePreview.innerHTML = "";

    const selectedFiles =
        Array.from(propertyImages.files || []);

    const totalImages =
        existingImageUrls.length + selectedFiles.length;

    imageCount.textContent =
        totalImages + " photograph(s) in this advertisement.";

    // SHOW EXISTING PHOTOGRAPHS

    existingImageUrls.forEach(function(imageUrl, index) {

        const item = document.createElement("div");
        item.className = "preview-item";

        const image = document.createElement("img");

        image.src = imageUrl;
        image.alt = "Existing property photograph";

        const caption = document.createElement("p");

        caption.textContent =
            "Existing photo " + (index + 1);

        item.append(image, caption);

        imagePreview.appendChild(item);
    });

    // SHOW NEWLY SELECTED PHOTOGRAPHS

    selectedFiles.forEach(function(file, index) {

        const item = document.createElement("div");
        item.className = "preview-item";

        const image = document.createElement("img");

        const objectUrl = URL.createObjectURL(file);

        previewObjectUrls.push(objectUrl);

        image.src = objectUrl;
        image.alt = file.name;

        const caption = document.createElement("p");

        caption.textContent =
            "New photo " + (index + 1);

        item.append(image, caption);

        imagePreview.appendChild(item);
    });

    if (totalImages === 0) {

        imageCount.textContent =
            "No photographs selected.";
    }
}


// UPDATE PREVIEW WHEN FILES ARE SELECTED

propertyImages.addEventListener(
    "change",
    renderImagePreview
);


// ================================
// ADMIN CHECK
// ================================

async function checkAdmin() {

    propertyList.textContent =
        "Checking administrator access...";

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (error || !user) {

        propertyList.textContent =
            "Administrator login required.";

        window.location.href = "admin-login.html";

        return false;
    }

    const {
        data,
        error: roleError
    } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();

    if (roleError || !data || data.role !== "admin") {

        propertyList.textContent =
            "Access denied. Administrator role not found.";

        await supabase.auth.signOut();

        return false;
    }

    return true;
}


// ================================
// LOAD PROPERTIES
// ================================

async function loadProperties() {

    propertyList.textContent =
        "Loading properties...";

    try {

        const {
            data,
            error
        } = await supabase
            .from("properties")
            .select("*")
            .order("created_at", {
                ascending: false
            });

        if (error) throw error;

        propertyList.innerHTML = "";

        if (!data || data.length === 0) {

            propertyList.textContent =
                "No properties have been added yet.";

            return;
        }

        data.forEach(function(property) {

            const item =
                document.createElement("div");

            item.className = "admin-property";

            const title = document.createElement("h3");
            title.textContent = property.title;

            const type = document.createElement("p");
            type.textContent =
                "Type: " + property.property_type;

            const status = document.createElement("p");
            status.textContent =
                "Status: " + property.status;

            const location = document.createElement("p");
            location.textContent =
                "Location: " +
                (property.location || "Not specified");

            const price = document.createElement("p");
            price.textContent =
                "Price: " +
                (property.price !== null
                    ? "₦" + Number(property.price).toLocaleString("en-NG")
                    : "Not specified");

            const description = document.createElement("p");
            description.textContent =
                property.description || "";

            item.append(
                title,
                type,
                status,
                location,
                price,
                description
            );

            // PROPERTY PHOTOGRAPHS

            const images = Array.isArray(property.images)
                ? property.images
                : [];

            const photoContainer =
                document.createElement("div");

            images.forEach(function(imageUrl) {

                const image =
                    document.createElement("img");

                image.src = imageUrl;
                image.alt = property.title;

                photoContainer.appendChild(image);
            });

            if (images.length > 0) {

                const photoCount =
                    document.createElement("p");

                photoCount.textContent =
                    images.length + " photograph(s) uploaded.";

                item.append(photoCount, photoContainer);

            } else {

                const noPhotos =
                    document.createElement("p");

                noPhotos.textContent =
                    "No photographs uploaded.";

                item.appendChild(noPhotos);
            }

            // EDIT BUTTON

            const editButton =
                document.createElement("button");

            editButton.textContent = "Edit Property";
            editButton.type = "button";
            editButton.className = "admin-button";

            editButton.addEventListener("click", function() {
                editProperty(property);
            });

            // DELETE BUTTON

            const deleteButton =
                document.createElement("button");

            deleteButton.textContent = "Delete Property";
            deleteButton.type = "button";
            deleteButton.className = "admin-button";
            deleteButton.style.background = "#dc2626";

            deleteButton.addEventListener("click", function() {
                deleteProperty(property);
            });

            item.append(editButton, deleteButton);

            propertyList.appendChild(item);
        });

    } catch (error) {

        propertyList.textContent =
            "PROPERTY ERROR: " + error.message;

        console.error(error);
    }
}


// ================================
// EDIT PROPERTY
// ================================

function editProperty(property) {

    editingPropertyId = property.id;

    existingImageUrls =
        Array.isArray(property.images)
            ? [...property.images]
            : [];

    document.getElementById("title").value =
        property.title || "";

    document.getElementById("propertyType").value =
        property.property_type || "";

    document.getElementById("status").value =
        property.status || "";

    document.getElementById("location").value =
        property.location || "";

    document.getElementById("price").value =
        property.price ?? "";

    document.getElementById("description").value =
        property.description || "";

    propertyImages.value = "";

    formHeading.textContent =
        "Edit Property";

    const submitButton =
        propertyForm.querySelector('button[type="submit"]');

    submitButton.textContent =
        "Update Property";

    cancelEditButton.style.display =
        "inline-block";

    adminMessage.textContent =
        "Editing: " + property.title +
        ". Existing photographs will be preserved. " +
        "Select additional photographs if needed.";

    renderImagePreview();

    propertyForm.scrollIntoView({
        behavior: "smooth"
    });
}


// ================================
// RESET FORM
// ================================

function resetEditMode() {

    editingPropertyId = null;

    existingImageUrls = [];

    clearPreviewObjectUrls();

    propertyForm.reset();

    imagePreview.innerHTML = "";

    imageCount.textContent =
        "No photographs selected.";

    formHeading.textContent =
        "Add New Property";

    const submitButton =
        propertyForm.querySelector('button[type="submit"]');

    submitButton.textContent =
        "Save Property";

    cancelEditButton.style.display =
        "none";
}


// CANCEL EDITING

cancelEditButton.addEventListener(
    "click",
    function() {

        resetEditMode();

        adminMessage.textContent =
            "Editing cancelled.";
    }
);


// ================================
// DELETE PROPERTY
// ================================

async function deleteProperty(property) {

    const confirmed = confirm(
        "Are you sure you want to permanently delete '" +
        property.title +
        "' and its photographs?"
    );

    if (!confirmed) return;

    adminMessage.textContent =
        "Deleting property...";

    try {

        const { error } = await supabase
            .from("properties")
            .delete()
            .eq("id", property.id);

        if (error) throw error;

        const imagePaths =
            (property.images || [])
                .map(function(imageUrl) {

                    const marker =
                        "/storage/v1/object/public/property-images/";

                    const position =
                        imageUrl.indexOf(marker);

                    if (position === -1) return null;

                    return decodeURIComponent(
                        imageUrl.substring(
                            position + marker.length
                        )
                    );

                })
                .filter(Boolean);

        if (imagePaths.length > 0) {

            const { error: storageError } =
                await supabase.storage
                    .from("property-images")
                    .remove(imagePaths);

            if (storageError) {

                adminMessage.textContent =
                    "Property deleted, but some photographs could not be removed: " +
                    storageError.message;

                await loadProperties();

                return;
            }
        }

        if (editingPropertyId === property.id) {
            resetEditMode();
        }

        adminMessage.textContent =
            "Property and photographs deleted successfully!";

        await loadProperties();

    } catch (error) {

        adminMessage.textContent =
            "Delete error: " + error.message;

        console.error(error);
    }
}


// ================================
// SAVE OR UPDATE PROPERTY
// ================================

propertyForm.addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const submitButton =
            propertyForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;

        submitButton.textContent =
            "Please wait...";

        adminMessage.textContent =
            editingPropertyId
                ? "Updating property and photographs..."
                : "Saving property and photographs...";

        const newlyUploadedPaths = [];

        try {

            const title =
                document.getElementById("title").value.trim();

            const propertyType =
                document.getElementById("propertyType").value;

            const status =
                document.getElementById("status").value;

            const location =
                document.getElementById("location").value.trim();

            const price =
                document.getElementById("price").value;

            const description =
                document.getElementById("description").value.trim();

            const files =
                Array.from(propertyImages.files || []);

            const imageUrls = [...existingImageUrls];

            // UPLOAD ALL SELECTED PHOTOGRAPHS

            for (const file of files) {

                if (!file.type.startsWith("image/")) {
                    throw new Error(
                        file.name + " is not a valid image."
                    );
                }

                const extension =
                    file.name.includes(".")
                        ? file.name.split(".").pop().toLowerCase()
                        : "jpg";

                const filePath =
                    `${crypto.randomUUID()}.${extension}`;

                const { error: uploadError } =
                    await supabase.storage
                        .from("property-images")
                        .upload(filePath, file);

                if (uploadError) throw uploadError;

                newlyUploadedPaths.push(filePath);

                const { data: urlData } =
                    supabase.storage
                        .from("property-images")
                        .getPublicUrl(filePath);

                imageUrls.push(urlData.publicUrl);
            }

            const propertyData = {

                title: title,
                property_type: propertyType,
                status: status,
                location: location,
                price: price ? Number(price) : null,
                description: description,
                images: imageUrls
            };

            // UPDATE EXISTING PROPERTY

            if (editingPropertyId) {

                const { error } = await supabase
                    .from("properties")
                    .update(propertyData)
                    .eq("id", editingPropertyId);

                if (error) throw error;

                adminMessage.textContent =
                    "Property updated successfully! " +
                    imageUrls.length +
                    " photograph(s) saved.";

            } else {

                // CREATE NEW PROPERTY

                const { error } = await supabase
                    .from("properties")
                    .insert([propertyData]);

                if (error) throw error;

                adminMessage.textContent =
                    "Property saved successfully! " +
                    imageUrls.length +
                    " photograph(s) uploaded.";
            }

            resetEditMode();

            await loadProperties();

        } catch (error) {

            console.error("Property save error:", error);

            // CLEAN UP NEW UPLOADS IF DATABASE SAVE FAILED

            if (newlyUploadedPaths.length > 0) {

                const { error: cleanupError } =
                    await supabase.storage
                        .from("property-images")
                        .remove(newlyUploadedPaths);

                if (cleanupError) {
                    console.error(
                        "Image cleanup error:",
                        cleanupError
                    );
                }
            }

            adminMessage.textContent =
                "Error: " + error.message;

        } finally {

            submitButton.disabled = false;

            submitButton.textContent =
                editingPropertyId
                    ? "Update Property"
                    : "Save Property";
        }
    }
);


// ================================
// LOGOUT
// ================================

logoutButton.addEventListener(
    "click",
    async function() {

        await supabase.auth.signOut();

        window.location.href =
            "admin-login.html";
    }
);


// ================================
// START ADMIN DASHBOARD
// ================================

async function startDashboard() {

    const isAdmin = await checkAdmin();

    if (isAdmin) {
        await loadProperties();
    }
}

startDashboard();
