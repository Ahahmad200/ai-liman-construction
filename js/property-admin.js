import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://ospcafhxywbwhjgvnoxq.supabase.co";

const SUPABASE_ANON_KEY =
    "sb_publishable_7wjYcysMxhqjMOQu_gptKw_VqEXJY_U";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const propertyList =
    document.getElementById("propertyList");

const logoutButton =
    document.getElementById("logoutButton");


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

    if (error) {
        propertyList.textContent =
            "Login check error: " + error.message;
        return false;
    }

    if (!user) {
        propertyList.textContent =
            "No administrator is logged in.";

        window.location.href =
            "admin-login.html";

        return false;
    }

    propertyList.textContent =
        "Administrator verified. Loading properties...";

    const {
        data,
        error: roleError
    } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();

    if (roleError) {

        propertyList.textContent =
            "Role error: " + roleError.message;

        return false;
    }

    if (!data || data.role !== "admin") {

        propertyList.textContent =
import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL =
    "https://ospcafhxywbwhjgvnoxq.supabase.co";

// KEEP YOUR EXISTING PUBLISHABLE KEY HERE
const SUPABASE_ANON_KEY =
    "PASTE YOUR EXISTING PUBLISHABLE KEY HERE";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const propertyList =
    document.getElementById("propertyList");

const logoutButton =
    document.getElementById("logoutButton");

const propertyForm =
    document.getElementById("propertyForm");

const adminMessage =
    document.getElementById("adminMessage");

let editingPropertyId = null;
let existingImageUrls = [];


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
        "Loading properties from Supabase...";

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

        if (!data || data.length === 0) {

            propertyList.textContent =
                "No properties have been added yet.";

            return;
        }

        propertyList.innerHTML = "";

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
                (property.price || "Not specified");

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

            // DISPLAY PROPERTY PHOTOS

            if (property.images && property.images.length > 0) {

                const photoContainer =
                    document.createElement("div");

                property.images.forEach(function(imageUrl) {

                    const image =
                        document.createElement("img");

                    image.src = imageUrl;
                    image.alt = property.title;

                    image.style.width = "150px";
                    image.style.height = "110px";
                    image.style.objectFit = "cover";
                    image.style.margin = "8px";
                    image.style.borderRadius = "6px";

                    photoContainer.appendChild(image);

                });

                item.appendChild(photoContainer);
            }

            // EDIT BUTTON

            const editButton =
                document.createElement("button");

            editButton.textContent = "Edit Property";

            editButton.type = "button";

            editButton.addEventListener("click", function() {
                editProperty(property);
            });

            // DELETE BUTTON

            const deleteButton =
                document.createElement("button");

            deleteButton.textContent = "Delete Property";

            deleteButton.type = "button";

            deleteButton.style.marginLeft = "10px";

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

    existingImageUrls = property.images || [];

    document.getElementById("title").value =
        property.title || "";

    document.getElementById("propertyType").value =
        property.property_type || "";

    document.getElementById("status").value =
        property.status || "";

    document.getElementById("location").value =
        property.location || "";

    document.getElementById("price").value =
        property.price || "";

    document.getElementById("description").value =
        property.description || "";

    document.getElementById("propertyImages").value = "";

    const submitButton =
        propertyForm.querySelector('button[type="submit"]');

    if (submitButton) {
        submitButton.textContent = "Update Property";
    }

    adminMessage.textContent =
        "Editing: " + property.title +
        ". Existing photographs will be preserved.";

    propertyForm.scrollIntoView({
        behavior: "smooth"
    });
}


// ================================
// RESET EDIT MODE
// ================================

function resetEditMode() {

    editingPropertyId = null;

    existingImageUrls = [];

    propertyForm.reset();

    const submitButton =
        propertyForm.querySelector('button[type="submit"]');

    if (submitButton) {
        submitButton.textContent = "Save Property";
    }
}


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

        // Delete property record

        const { error } = await supabase
            .from("properties")
            .delete()
            .eq("id", property.id);

        if (error) throw error;

        // Find uploaded photo paths

        const imagePaths = (property.images || [])
            .map(function(imageUrl) {

                const marker =
                    "/storage/v1/object/public/property-images/";

                const position =
                    imageUrl.indexOf(marker);

                if (position === -1) return null;

                return decodeURIComponent(
                    imageUrl.substring(position + marker.length)
                );

            })
            .filter(Boolean);

        // Delete uploaded photographs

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

        adminMessage.textContent =
            editingPropertyId
                ? "Updating property..."
                : "Saving property...";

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
                document.getElementById("propertyImages").files;

            const imageUrls = [...existingImageUrls];

            // UPLOAD NEW PHOTOGRAPHS

            for (const file of files) {

                const extension =
                    file.name.split(".").pop().toLowerCase();

                const filePath =
                    `${crypto.randomUUID()}.${extension}`;

                const { error: uploadError } =
                    await supabase.storage
                        .from("property-images")
                        .upload(filePath, file);

                if (uploadError) throw uploadError;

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
                price: price || null,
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
                    "Property updated successfully!";

            } else {

                // SAVE NEW PROPERTY

                const { error } = await supabase
                    .from("properties")
                    .insert([propertyData]);

                if (error) throw error;

                adminMessage.textContent =
                    "Property and photographs saved successfully!";
            }

            resetEditMode();

            await loadProperties();

        } catch (error) {

            console.error("Property save error:", error);

            adminMessage.textContent =
                "Error: " + error.message;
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
