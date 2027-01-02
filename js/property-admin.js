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


// ========================================
// COMMON HELPERS
// ========================================

function element(id) {
    return document.getElementById(id);
}

function showMessage(id, message, success = true) {
    const target = element(id);

    if (!target) return;

    target.textContent = message;
    target.style.color = success ? "#166534" : "#dc2626";
}

function getFiles(id) {
    return Array.from(element(id)?.files || []);
}

function getChecked(id) {
    return element(id).checked;
}

function getValue(id) {
    return element(id).value.trim();
}

function setValue(id, value) {
    element(id).value = value ?? "";
}

function setButtonLoading(button, loading, normalText) {
    button.disabled = loading;
    button.textContent = loading ? "Please wait..." : normalText;
}

function getExtension(file) {
    const extension = file.name.includes(".")
        ? file.name.split(".").pop().toLowerCase()
        : "";

    return /^[a-z0-9]{1,8}$/.test(extension)
        ? extension
        : "jpg";
}


// ========================================
// YOUTUBE VIDEO HELPERS
// ========================================

// Extract a valid YouTube video ID from a URL.

function getYouTubeVideoId(value) {

    try {

        const url = new URL(value.trim());

        const hostname = url.hostname
            .toLowerCase()
            .replace(/^www\./, "");

        let videoId = null;

        // Shortened YouTube links:
        // https://youtu.be/VIDEO_ID

        if (hostname === "youtu.be") {

            videoId = url.pathname
                .split("/")
                .filter(Boolean)[0];

        }

        // Standard YouTube links.

        else if (
            hostname === "youtube.com" ||
            hostname === "m.youtube.com" ||
            hostname === "music.youtube.com" ||
            hostname === "youtube-nocookie.com"
        ) {

            const path = url.pathname.replace(/\/+$/, "");

            const segments = path
                .split("/")
                .filter(Boolean);

            // https://www.youtube.com/watch?v=VIDEO_ID

            if (path === "/watch") {

                videoId = url.searchParams.get("v");

            }

            // YouTube Shorts:
            // https://www.youtube.com/shorts/VIDEO_ID

            else if (
                segments[0] === "shorts" ||
                segments[0] === "embed" ||
                segments[0] === "live"
            ) {

                videoId = segments[1];

            }
        }

        // YouTube video IDs contain exactly 11 valid characters.

        if (
            !videoId ||
            !/^[A-Za-z0-9_-]{11}$/.test(videoId)
        ) {
            return null;
        }

        return videoId;

    } catch {

        return null;
    }
}


// Read multiple YouTube links from a textarea.
// Each video must be on a separate line.

function getYouTubeUrls(textareaId) {

    const textarea = element(textareaId);

    if (!textarea) return [];

    const lines = textarea.value.split(/\r?\n/);

    const urls = [];
    const seenIds = new Set();

    lines.forEach((line, index) => {

        const value = line.trim();

        if (!value) return;

        const videoId = getYouTubeVideoId(value);

        if (!videoId) {

            throw new Error(
                "Invalid YouTube link on line " +
                (index + 1) +
                ". Please enter a valid YouTube video, Shorts, or youtu.be link."
            );
        }

        // Avoid saving the same video more than once.

        if (!seenIds.has(videoId)) {

            urls.push(
                "https://www.youtube.com/watch?v=" + videoId
            );

            seenIds.add(videoId);
        }
    });

    return urls;
}


// Restore saved YouTube links when editing a record.

function setYouTubeUrls(textareaId, urls) {

    const textarea = element(textareaId);

    if (!textarea) return;

    textarea.value = Array.isArray(urls)
        ? urls.join("\n")
        : "";
}


// ========================================
// STORAGE HELPERS
// ========================================

async function uploadWebsiteImages(files, folder) {

    const uploaded = [];

    try {

        for (const file of files) {

            if (!file.type.startsWith("image/")) {
                throw new Error(
                    file.name + " is not a valid image."
                );
            }

            const path =
                folder + "/" +
                crypto.randomUUID() + "." +
                getExtension(file);

            const { error } = await supabase.storage
                .from("website-images")
                .upload(path, file);

            if (error) throw error;

            const { data } = supabase.storage
                .from("website-images")
                .getPublicUrl(path);

            uploaded.push({
                path: path,
                url: data.publicUrl
            });
        }

        return uploaded;

    } catch (error) {

        const paths = uploaded.map(item => item.path);

        if (paths.length) {
            await supabase.storage
                .from("website-images")
                .remove(paths);
        }

        throw error;
    }
}


function getStoragePath(url, bucket) {

    if (!url) return null;

    try {

        const marker =
            "/storage/v1/object/public/" + bucket + "/";

        const position = url.indexOf(marker);

        if (position === -1) return null;

        return decodeURIComponent(
            url.substring(position + marker.length)
        );

    } catch {
        return null;
    }
}


async function removeWebsiteImages(urls) {

    const paths = urls
        .map(url => getStoragePath(url, "website-images"))
        .filter(Boolean);

    if (!paths.length) return;

    const { error } = await supabase.storage
        .from("website-images")
        .remove(paths);

    if (error) {
        console.error("Image removal error:", error);
        throw error;
    }
}


// ========================================
// IMAGE PREVIEW HELPER
// ========================================

function createPreviewManager(inputId, previewId) {

    const input = element(inputId);
    const preview = element(previewId);

    let existingUrls = [];
    let objectUrls = [];

    function clearObjectUrls() {

        objectUrls.forEach(url => {
            URL.revokeObjectURL(url);
        });

        objectUrls = [];
    }

    function render() {

        clearObjectUrls();

        preview.innerHTML = "";

        const files = getFiles(inputId);

        const allImages = [
            ...existingUrls.map(url => ({
                url: url,
                caption: "Existing photograph"
            })),

            ...files.map(file => {

                const url = URL.createObjectURL(file);

                objectUrls.push(url);

                return {
                    url: url,
                    caption: file.name
                };
            })
        ];

        allImages.forEach((item, index) => {

            const wrapper = document.createElement("div");
            wrapper.className = "preview-item";

            const image = document.createElement("img");

            image.src = item.url;
            image.alt = item.caption;

            const caption = document.createElement("p");

            caption.textContent =
                item.caption + " (" + (index + 1) + ")";

            wrapper.append(image, caption);

            preview.appendChild(wrapper);
        });
    }

    input.addEventListener("change", render);

    function setExisting(urls) {
        existingUrls = Array.isArray(urls)
            ? [...urls]
            : [];

        render();
    }

    function clear() {
        existingUrls = [];
        clearObjectUrls();
        preview.innerHTML = "";
        input.value = "";
    }

    function getExisting() {
        return [...existingUrls];
    }

    return {
        render,
        setExisting,
        clear,
        getExisting
    };
}


// ========================================
// PROPERTY MANAGEMENT
// ========================================

const propertyList = element("propertyList");
const logoutButton = element("logoutButton");
const propertyForm = element("propertyForm");
const adminMessage = element("adminMessage");
const propertyImages = element("propertyImages");
const imagePreview = element("imagePreview");
const imageCount = element("imageCount");
const formHeading = element("formHeading");
const cancelEditButton = element("cancelEditButton");

let editingPropertyId = null;
let existingPropertyImages = [];
let propertyPreviewUrls = [];

function clearPropertyPreviewUrls() {

    propertyPreviewUrls.forEach(url => {
        URL.revokeObjectURL(url);
    });

    propertyPreviewUrls = [];
}


function renderPropertyImagePreview() {

    clearPropertyPreviewUrls();

    imagePreview.innerHTML = "";

    const files = getFiles("propertyImages");

    const total =
        existingPropertyImages.length + files.length;

    imageCount.textContent =
        total + " photograph(s) selected.";

    existingPropertyImages.forEach((url, index) => {

        const item = document.createElement("div");
        item.className = "preview-item";

        const image = document.createElement("img");
        image.src = url;
        image.alt = "Existing property photograph";

        const caption = document.createElement("p");
        caption.textContent = "Existing photo " + (index + 1);

        item.append(image, caption);
        imagePreview.appendChild(item);
    });

    files.forEach((file, index) => {

        const item = document.createElement("div");
        item.className = "preview-item";

        const image = document.createElement("img");

        const url = URL.createObjectURL(file);
        propertyPreviewUrls.push(url);

        image.src = url;
        image.alt = file.name;

        const caption = document.createElement("p");
        caption.textContent = "New photo " + (index + 1);

        item.append(image, caption);
        imagePreview.appendChild(item);
    });

    if (!total) {
        imageCount.textContent = "No photographs selected.";
    }
}

propertyImages.addEventListener(
    "change",
    renderPropertyImagePreview
);


// ========================================
// ADMIN AUTHENTICATION
// ========================================

async function checkAdmin() {

    propertyList.textContent =
        "Checking administrator access...";

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (error || !user) {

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

        window.location.href = "admin-login.html";

        return false;
    }

    return true;
}


// ========================================
// LOAD PROPERTIES
// ========================================

async function loadProperties() {

    propertyList.textContent = "Loading properties...";

    try {

        const { data, error } = await supabase
            .from("properties")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        propertyList.innerHTML = "";

        if (!data?.length) {

            propertyList.textContent =
                "No properties have been added yet.";

            return;
        }

        data.forEach(property => {

            const item = document.createElement("div");
            item.className = "admin-property";

            const title = document.createElement("h3");
            title.textContent = property.title;

            const type = document.createElement("p");
            type.textContent = "Type: " + property.property_type;

            const status = document.createElement("p");
            status.textContent = "Status: " + property.status;

            const location = document.createElement("p");
            location.textContent =
                "Location: " + (property.location || "Not specified");

            const price = document.createElement("p");
            price.textContent =
                "Price: " +
                (property.price !== null
                    ? "₦" + Number(property.price).toLocaleString("en-NG")
                    : "Not specified");

            const description = document.createElement("p");
            description.textContent = property.description || "";

            item.append(
                title,
                type,
                status,
                location,
                price,
                description
            );

            const images = Array.isArray(property.images)
                ? property.images
                : [];

            const photoContainer = document.createElement("div");

            images.forEach(url => {

                const image = document.createElement("img");

                image.src = url;
                image.alt = property.title;

                photoContainer.appendChild(image);
            });

            const photoCount = document.createElement("p");

            photoCount.textContent =
                images.length + " photograph(s) uploaded.";

            // Display the number of attached YouTube videos.

            const videos = Array.isArray(property.youtube_urls)
                ? property.youtube_urls
                : [];

            const videoCount = document.createElement("p");

            videoCount.textContent =
                videos.length + " YouTube video(s) attached.";

            item.append(
                photoCount,
                photoContainer,
                videoCount
            );

            const editButton = document.createElement("button");

            editButton.textContent = "Edit Property";
            editButton.type = "button";
            editButton.className = "admin-button";

            editButton.addEventListener("click", () => {
                editProperty(property);
            });

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete Property";
            deleteButton.type = "button";
            deleteButton.className = "admin-button";
            deleteButton.style.background = "#dc2626";

            deleteButton.addEventListener("click", () => {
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


// ========================================
// EDIT PROPERTY
// ========================================

function editProperty(property) {

    editingPropertyId = property.id;

    existingPropertyImages = Array.isArray(property.images)
        ? [...property.images]
        : [];

    setValue("title", property.title);
    setValue("propertyType", property.property_type);
    setValue("status", property.status);
    setValue("location", property.location);
    setValue("price", property.price);
    setValue("description", property.description);

    // Restore previously saved YouTube links.

    setYouTubeUrls(
        "propertyYoutubeUrls",
        property.youtube_urls
    );

    propertyImages.value = "";

    formHeading.textContent = "Edit Property";

    propertyForm.querySelector(
        'button[type="submit"]'
    ).textContent = "Update Property";

    cancelEditButton.style.display = "inline-block";

    adminMessage.textContent =
        "Editing: " + property.title +
        ". Existing photographs and videos will be preserved.";

    renderPropertyImagePreview();

    propertyForm.scrollIntoView({ behavior: "smooth" });
}


// ========================================
// RESET PROPERTY FORM
// ========================================

function resetPropertyForm() {

    editingPropertyId = null;
    existingPropertyImages = [];

    clearPropertyPreviewUrls();

    propertyForm.reset();

    imagePreview.innerHTML = "";

    imageCount.textContent = "No photographs selected.";

    formHeading.textContent = "Add New Property";

    propertyForm.querySelector(
        'button[type="submit"]'
    ).textContent = "Save Property";

    cancelEditButton.style.display = "none";
}

cancelEditButton.addEventListener("click", () => {

    resetPropertyForm();

    adminMessage.textContent = "Editing cancelled.";
});


// ========================================
// DELETE PROPERTY
// ========================================

async function deleteProperty(property) {

    if (!confirm(
        "Permanently delete '" + property.title +
        "', its photographs and its YouTube video links?"
    )) return;

    adminMessage.textContent = "Deleting property...";

    try {

        const { error } = await supabase
            .from("properties")
            .delete()
            .eq("id", property.id);

        if (error) throw error;

        const paths = (property.images || [])
            .map(url => getStoragePath(url, "property-images"))
            .filter(Boolean);

        if (paths.length) {

            const { error: storageError } = await supabase.storage
                .from("property-images")
                .remove(paths);

            if (storageError) {
                throw new Error(
                    "Property deleted, but image cleanup failed: " +
                    storageError.message
                );
            }
        }

        if (editingPropertyId === property.id) {
            resetPropertyForm();
        }

        adminMessage.textContent =
            "Property deleted successfully!";

        await loadProperties();

    } catch (error) {

        adminMessage.textContent =
            "Delete error: " + error.message;

        console.error(error);
    }
}


// ========================================
// SAVE PROPERTY
// ========================================

propertyForm.addEventListener("submit", async event => {

    event.preventDefault();

    const button = propertyForm.querySelector(
        'button[type="submit"]'
    );

    const wasEditing = Boolean(editingPropertyId);

    setButtonLoading(button, true, "Save Property");

    adminMessage.textContent = "Saving property...";

    const uploadedPaths = [];

    try {

        // Validate and collect YouTube links first.

        const youtubeUrls = getYouTubeUrls(
            "propertyYoutubeUrls"
        );

        const imageUrls = [...existingPropertyImages];

        for (const file of getFiles("propertyImages")) {

            if (!file.type.startsWith("image/")) {
                throw new Error(file.name + " is not an image.");
            }

            const path =
                crypto.randomUUID() + "." + getExtension(file);

            const { error } = await supabase.storage
                .from("property-images")
                .upload(path, file);

            if (error) throw error;

            uploadedPaths.push(path);

            const { data } = supabase.storage
                .from("property-images")
                .getPublicUrl(path);

            imageUrls.push(data.publicUrl);
        }

        const propertyData = {

            title: getValue("title"),
            property_type: element("propertyType").value,
            status: element("status").value,
            location: getValue("location"),

            price: element("price").value
                ? Number(element("price").value)
                : null,

            description: getValue("description"),

            images: imageUrls,

            // Save all YouTube links in Supabase.

            youtube_urls: youtubeUrls
        };

        let error;

        if (editingPropertyId) {

            ({ error } = await supabase
                .from("properties")
                .update(propertyData)
                .eq("id", editingPropertyId));

        } else {

            ({ error } = await supabase
                .from("properties")
                .insert([propertyData]));
        }

        if (error) throw error;

        resetPropertyForm();

        adminMessage.textContent =
            wasEditing
                ? "Property updated successfully!"
                : "Property added successfully!";

        await loadProperties();

    } catch (error) {

        console.error(error);

        if (uploadedPaths.length) {

            await supabase.storage
                .from("property-images")
                .remove(uploadedPaths);
        }

        adminMessage.textContent =
            "Property error: " + error.message;

    } finally {

        button.disabled = false;

        button.textContent =
            editingPropertyId
                ? "Update Property"
                : "Save Property";
    }
});


// ========================================
// GENERIC CONTENT LIST
// ========================================

function makeContentCard(
    record,
    fields,
    images,
    edit,
    remove,
    videos = null
) {

    const card = document.createElement("div");
    card.className = "admin-list-item";

    const heading = document.createElement("h3");
    heading.textContent = record[fields.title] || "Untitled";

    card.appendChild(heading);

    fields.details.forEach(field => {

        const paragraph = document.createElement("p");

        paragraph.textContent =
            field.label + ": " + (record[field.key] || "Not specified");

        card.appendChild(paragraph);
    });

    const imageContainer = document.createElement("div");

    images.forEach(url => {

        const image = document.createElement("img");

        image.src = url;
        image.alt = record[fields.title] || "Website photograph";

        imageContainer.appendChild(image);
    });

    card.appendChild(imageContainer);

    // Show the number of YouTube videos when this content supports videos.

    if (Array.isArray(videos)) {

        const videoCount = document.createElement("p");

        videoCount.textContent =
            videos.length + " YouTube video(s) attached.";

        card.appendChild(videoCount);
    }

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.className = "admin-button";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", edit);

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "admin-button";
    deleteButton.style.background = "#dc2626";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", remove);

    card.append(editButton, deleteButton);

    return card;
}


// ========================================
// GENERIC LOAD CONTENT
// ========================================

async function loadContent(
    table,
    listId,
    fields,
    imageField,
    edit,
    remove,
    videoField = null
) {

    const list = element(listId);

    list.textContent = "Loading...";

    try {

        const { data, error } = await supabase
            .from(table)
            .select("*")
            .order("display_order", { ascending: true });

        if (error) throw error;

        list.innerHTML = "";

        if (!data?.length) {

            list.textContent = "No records have been added yet.";

            return;
        }

        data.forEach(record => {

            const images = Array.isArray(record[imageField])
                ? record[imageField]
                : record[imageField]
                    ? [record[imageField]]
                    : [];

            const videos = videoField
                ? (
                    Array.isArray(record[videoField])
                        ? record[videoField]
                        : []
                )
                : null;

            const card = makeContentCard(
                record,
                fields,
                images,
                () => edit(record),
                () => remove(record),
                videos
            );

            list.appendChild(card);
        });

    } catch (error) {

        list.textContent =
            "Loading error: " + error.message;

        console.error(error);
    }
}


// ========================================
// PROJECT MANAGEMENT
// ========================================

const projectPreview = createPreviewManager(
    "projectImages",
    "projectImagePreview"
);

let editingProjectId = null;

async function loadProjects() {

    await loadContent(
        "website_projects",
        "projectList",
        {
            title: "title",
            details: [
                { key: "category", label: "Category" },
                { key: "location", label: "Location" },
                { key: "status", label: "Status" },
                { key: "is_published", label: "Published" }
            ]
        },
        "images",
        editProject,
        deleteProject
    );
}


function editProject(project) {

    editingProjectId = project.id;

    setValue("projectId", project.id);
    setValue("projectTitle", project.title);
    setValue("projectCategory", project.category);
    setValue("projectLocation", project.location);
    setValue("projectStatus", project.status);
    setValue("projectDescription", project.description);
    setValue("projectOrder", project.display_order);

    element("projectPublished").checked =
        project.is_published;

    element("projectImages").value = "";

    projectPreview.setExisting(project.images || []);

    element("cancelProjectEdit").style.display = "inline-block";

    element("projectForm").querySelector(
        'button[type="submit"]'
    ).textContent = "Update Project";

    element("projectForm").scrollIntoView({ behavior: "smooth" });
}


function resetProjectForm() {

    editingProjectId = null;

    element("projectForm").reset();

    setValue("projectOrder", "0");

    element("projectPublished").checked = true;

    projectPreview.clear();

    element("cancelProjectEdit").style.display = "none";

    element("projectForm").querySelector(
        'button[type="submit"]'
    ).textContent = "Save Project";
}


element("cancelProjectEdit").addEventListener("click", () => {

    resetProjectForm();

    showMessage("projectMessage", "Editing cancelled.");
});


element("projectForm").addEventListener("submit", async event => {

    event.preventDefault();

    const button = element("projectForm").querySelector(
        'button[type="submit"]'
    );

    const wasEditing = Boolean(editingProjectId);

    setButtonLoading(button, true, "Save Project");

    showMessage("projectMessage", "Saving project...");

    let uploaded = [];

    try {

        const images = projectPreview.getExisting();

        uploaded = await uploadWebsiteImages(
            getFiles("projectImages"),
            "projects"
        );

        uploaded.forEach(item => images.push(item.url));

        const projectData = {

            title: getValue("projectTitle"),
            category: element("projectCategory").value,
            location: getValue("projectLocation"),
            status: element("projectStatus").value,
            description: getValue("projectDescription"),
            images: images,
            display_order: Number(element("projectOrder").value || 0),
            is_published: getChecked("projectPublished")
        };

        let error;

        if (editingProjectId) {

            ({ error } = await supabase
                .from("website_projects")
                .update(projectData)
                .eq("id", editingProjectId));

        } else {

            ({ error } = await supabase
                .from("website_projects")
                .insert([projectData]));
        }

        if (error) throw error;

        resetProjectForm();

        showMessage(
            "projectMessage",
            wasEditing
                ? "Project updated successfully!"
                : "Project added successfully!"
        );

        await loadProjects();

    } catch (error) {

        if (uploaded.length) {
            await removeWebsiteImages(
                uploaded.map(item => item.url)
            );
        }

        showMessage(
            "projectMessage",
            "Project error: " + error.message,
            false
        );

        console.error(error);

    } finally {

        button.disabled = false;

        button.textContent =
            editingProjectId ? "Update Project" : "Save Project";
    }
});


async function deleteProject(project) {

    if (!confirm(
        "Delete project '" + project.title + "' and its photographs?"
    )) return;

    try {

        const { error } = await supabase
            .from("website_projects")
            .delete()
            .eq("id", project.id);

        if (error) throw error;

        await removeWebsiteImages(project.images || []);

        if (editingProjectId === project.id) {
            resetProjectForm();
        }

        showMessage("projectMessage", "Project deleted successfully!");

        await loadProjects();

    } catch (error) {

        showMessage(
            "projectMessage",
            "Delete error: " + error.message,
            false
        );
    }
}


// ========================================
// OFFICIALS MANAGEMENT
// ========================================

const teamPreview = createPreviewManager(
    "teamPhoto",
    "teamPhotoPreview"
);

let editingTeamId = null;
let existingTeamPhoto = null;

async function loadTeam() {

    await loadContent(
        "website_team_members",
        "teamList",
        {
            title: "full_name",
            details: [
                { key: "position", label: "Position" },
                { key: "is_published", label: "Published" }
            ]
        },
        "photo_url",
        editTeam,
        deleteTeam
    );
}


function editTeam(member) {

    editingTeamId = member.id;
    existingTeamPhoto = member.photo_url || null;

    setValue("teamMemberId", member.id);
    setValue("teamName", member.full_name);
    setValue("teamPosition", member.position);
    setValue("teamBiography", member.biography);
    setValue("teamOrder", member.display_order);

    element("teamPublished").checked = member.is_published;

    element("teamPhoto").value = "";

    teamPreview.setExisting(
        existingTeamPhoto ? [existingTeamPhoto] : []
    );

    element("cancelTeamEdit").style.display = "inline-block";

    element("teamForm").querySelector(
        'button[type="submit"]'
    ).textContent = "Update Official";

    element("teamForm").scrollIntoView({ behavior: "smooth" });
}


function resetTeamForm() {

    editingTeamId = null;
    existingTeamPhoto = null;

    element("teamForm").reset();

    setValue("teamOrder", "0");

    element("teamPublished").checked = true;

    teamPreview.clear();

    element("cancelTeamEdit").style.display = "none";

    element("teamForm").querySelector(
        'button[type="submit"]'
    ).textContent = "Save Official";
}


element("cancelTeamEdit").addEventListener("click", () => {

    resetTeamForm();

    showMessage("teamMessage", "Editing cancelled.");
});


element("teamForm").addEventListener("submit", async event => {

    event.preventDefault();

    const button = element("teamForm").querySelector(
        'button[type="submit"]'
    );

    const wasEditing = Boolean(editingTeamId);

    setButtonLoading(button, true, "Save Official");

    showMessage("teamMessage", "Saving official...");

    let uploaded = [];

    try {

        let photoUrl = existingTeamPhoto;

        const files = getFiles("teamPhoto");

        if (files.length) {

            uploaded = await uploadWebsiteImages(
                files.slice(0, 1),
                "officials"
            );

            photoUrl = uploaded[0].url;
        }

        const teamData = {

            full_name: getValue("teamName"),
            position: getValue("teamPosition"),
            biography: getValue("teamBiography"),
            photo_url: photoUrl,
            display_order: Number(element("teamOrder").value || 0),
            is_published: getChecked("teamPublished")
        };

        let error;

        if (editingTeamId) {

            ({ error } = await supabase
                .from("website_team_members")
                .update(teamData)
                .eq("id", editingTeamId));

        } else {

            ({ error } = await supabase
                .from("website_team_members")
                .insert([teamData]));
        }

        if (error) throw error;

        if (
            wasEditing &&
            uploaded.length &&
            existingTeamPhoto &&
            existingTeamPhoto !== photoUrl
        ) {
            try {
                await removeWebsiteImages([existingTeamPhoto]);
            } catch (cleanupError) {
                console.error(cleanupError);
            }
        }

        resetTeamForm();

        showMessage(
            "teamMessage",
            wasEditing
                ? "Official updated successfully!"
                : "Official added successfully!"
        );

        await loadTeam();

    } catch (error) {

        if (uploaded.length) {
            await removeWebsiteImages(
                uploaded.map(item => item.url)
            );
        }

        showMessage(
            "teamMessage",
            "Official error: " + error.message,
            false
        );

        console.error(error);

    } finally {

        button.disabled = false;

        button.textContent =
            editingTeamId ? "Update Official" : "Save Official";
    }
});


async function deleteTeam(member) {

    if (!confirm(
        "Delete official '" + member.full_name + "'?"
    )) return;

    try {

        const { error } = await supabase
            .from("website_team_members")
            .delete()
            .eq("id", member.id);

        if (error) throw error;

        if (member.photo_url) {
            await removeWebsiteImages([member.photo_url]);
        }

        if (editingTeamId === member.id) {
            resetTeamForm();
        }

        showMessage("teamMessage", "Official deleted successfully!");

        await loadTeam();

    } catch (error) {

        showMessage(
            "teamMessage",
            "Delete error: " + error.message,
            false
        );
    }
}


// ========================================
// ADVERTISEMENT MANAGEMENT
// ========================================

const advertisementPreview = createPreviewManager(
    "advertisementImages",
    "advertisementImagePreview"
);

let editingAdvertisementId = null;

async function loadAdvertisements() {

    await loadContent(
        "website_advertisements",
        "advertisementList",
        {
            title: "title",
            details: [
                { key: "category", label: "Category" },
                { key: "link_url", label: "Destination" },
                { key: "is_published", label: "Published" }
            ]
        },
        "images",
        editAdvertisement,
        deleteAdvertisement,
        "youtube_urls"
    );
}


function editAdvertisement(ad) {

    editingAdvertisementId = ad.id;

    setValue("advertisementId", ad.id);
    setValue("advertisementTitle", ad.title);
    setValue("advertisementCategory", ad.category);
    setValue("advertisementDescription", ad.description);
    setValue("advertisementLink", ad.link_url);
    setValue("advertisementOrder", ad.display_order);

    // Restore previously saved YouTube links.

    setYouTubeUrls(
        "advertisementYoutubeUrls",
        ad.youtube_urls
    );

    element("advertisementPublished").checked =
        ad.is_published;

    element("advertisementImages").value = "";

    advertisementPreview.setExisting(ad.images || []);

    element("cancelAdvertisementEdit").style.display = "inline-block";

    element("advertisementForm").querySelector(
        'button[type="submit"]'
    ).textContent = "Update Advertisement";

    element("advertisementForm").scrollIntoView({
        behavior: "smooth"
    });
}


function resetAdvertisementForm() {

    editingAdvertisementId = null;

    element("advertisementForm").reset();

    setValue("advertisementOrder", "0");

    element("advertisementPublished").checked = true;

    advertisementPreview.clear();

    element("cancelAdvertisementEdit").style.display = "none";

    element("advertisementForm").querySelector(
        'button[type="submit"]'
    ).textContent = "Save Advertisement";
}


element("cancelAdvertisementEdit").addEventListener("click", () => {

    resetAdvertisementForm();

    showMessage(
        "advertisementMessage",
        "Editing cancelled."
    );
});


element("advertisementForm").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const button = element("advertisementForm").querySelector(
            'button[type="submit"]'
        );

        const wasEditing = Boolean(editingAdvertisementId);

        setButtonLoading(button, true, "Save Advertisement");

        showMessage(
            "advertisementMessage",
            "Saving advertisement..."
        );

        let uploaded = [];

        try {

            // Validate and collect YouTube links first.

            const youtubeUrls = getYouTubeUrls(
                "advertisementYoutubeUrls"
            );

            const images = advertisementPreview.getExisting();

            uploaded = await uploadWebsiteImages(
                getFiles("advertisementImages"),
                "advertisements"
            );

            uploaded.forEach(item => images.push(item.url));

            const advertisementData = {

                title: getValue("advertisementTitle"),
                category: element("advertisementCategory").value,
                description: getValue("advertisementDescription"),
                link_url: getValue("advertisementLink"),

                images: images,

                // Save all YouTube links in Supabase.

                youtube_urls: youtubeUrls,

                display_order: Number(
                    element("advertisementOrder").value || 0
                ),

                is_published: getChecked("advertisementPublished")
            };

            let error;

            if (editingAdvertisementId) {

                ({ error } = await supabase
                    .from("website_advertisements")
                    .update(advertisementData)
                    .eq("id", editingAdvertisementId));

            } else {

                ({ error } = await supabase
                    .from("website_advertisements")
                    .insert([advertisementData]));
            }

            if (error) throw error;

            resetAdvertisementForm();

            showMessage(
                "advertisementMessage",
                wasEditing
                    ? "Advertisement updated successfully!"
                    : "Advertisement added successfully!"
            );

            await loadAdvertisements();

        } catch (error) {

            if (uploaded.length) {
                await removeWebsiteImages(
                    uploaded.map(item => item.url)
                );
            }

            showMessage(
                "advertisementMessage",
                "Advertisement error: " + error.message,
                false
            );

            console.error(error);

        } finally {

            button.disabled = false;

            button.textContent =
                editingAdvertisementId
                    ? "Update Advertisement"
                    : "Save Advertisement";
        }
    }
);


async function deleteAdvertisement(ad) {

    if (!confirm(
        "Delete advertisement '" + ad.title +
        "', its photographs and its YouTube video links?"
    )) return;

    try {

        const { error } = await supabase
            .from("website_advertisements")
            .delete()
            .eq("id", ad.id);

        if (error) throw error;

        await removeWebsiteImages(ad.images || []);

        if (editingAdvertisementId === ad.id) {
            resetAdvertisementForm();
        }

        showMessage(
            "advertisementMessage",
            "Advertisement deleted successfully!"
        );

        await loadAdvertisements();

    } catch (error) {

        showMessage(
            "advertisementMessage",
            "Delete error: " + error.message,
            false
        );
    }
}


// ========================================
// HOMEPAGE HERO IMAGE MANAGEMENT
// ========================================

const heroPreview = createPreviewManager(
    "heroImage",
    "heroImagePreview"
);

let existingHeroImage = null;


async function loadHeroImage() {

    try {

        const { data, error } = await supabase
            .from("website_settings")
            .select("setting_value")
            .eq("setting_key", "homepage_hero")
            .maybeSingle();

        if (error) throw error;

        existingHeroImage =
            data?.setting_value?.url || null;

        heroPreview.setExisting(
            existingHeroImage ? [existingHeroImage] : []
        );

    } catch (error) {

        showMessage(
            "heroMessage",
            "Could not load homepage image: " + error.message,
            false
        );
    }
}


element("heroForm").addEventListener("submit", async event => {

    event.preventDefault();

    const button = element("heroForm").querySelector(
        'button[type="submit"]'
    );

    setButtonLoading(button, true, "Save Homepage Image");

    showMessage("heroMessage", "Uploading homepage image...");

    let uploaded = [];

    try {

        const files = getFiles("heroImage");

        if (!files.length) {
            throw new Error("Please select a photograph first.");
        }

        uploaded = await uploadWebsiteImages(
            files.slice(0, 1),
            "homepage"
        );

        const newImage = uploaded[0];

        const { error } = await supabase
            .from("website_settings")
            .upsert({
                setting_key: "homepage_hero",
                setting_value: {
                    url: newImage.url,
                    path: newImage.path
                },
                updated_at: new Date().toISOString()
            }, {
                onConflict: "setting_key"
            });

        if (error) throw error;

        const oldImage = existingHeroImage;

        existingHeroImage = newImage.url;

        element("heroImage").value = "";

        heroPreview.setExisting([newImage.url]);

        if (oldImage && oldImage !== newImage.url) {

            try {
                await removeWebsiteImages([oldImage]);
            } catch (cleanupError) {
                console.error(cleanupError);
            }
        }

        showMessage(
            "heroMessage",
            "Homepage image saved successfully!"
        );

    } catch (error) {

        if (uploaded.length) {
            await removeWebsiteImages(
                uploaded.map(item => item.url)
            );
        }

        showMessage(
            "heroMessage",
            "Homepage image error: " + error.message,
            false
        );

        console.error(error);

    } finally {

        button.disabled = false;

        button.textContent = "Save Homepage Image";
    }
});


// ========================================
// LOGOUT
// ========================================

logoutButton.addEventListener("click", async () => {

    await supabase.auth.signOut();

    window.location.href = "admin-login.html";
});


// ========================================
// DASHBOARD STARTUP
// ========================================

async function startDashboard() {

    const isAdmin = await checkAdmin();

    if (!isAdmin) return;

    await Promise.all([
        loadProperties(),
        loadProjects(),
        loadTeam(),
        loadAdvertisements(),
        loadHeroImage()
    ]);
}

startDashboard();
