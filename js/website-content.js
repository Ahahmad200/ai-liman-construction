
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
// TEMPORARY SCRIPT EXECUTION TEST

document.getElementById("teamGrid").textContent =
    "TEST: Website content JavaScript is running.";

document.getElementById("advertisementGrid").textContent =
    "TEST: Website content JavaScript is running.";
const propertyGrid = document.getElementById("propertyGrid");

// ==========================================
// FORMAT PROPERTY PRICE
// ==========================================

function formatPrice(price) {
    if (price === null || price === undefined || price === "") {
        return "Contact us for price";
    }

    return "₦" + Number(price).toLocaleString("en-NG");
}

// ==========================================
// EXTRACT VALID YOUTUBE VIDEO ID
// ==========================================

function getYouTubeVideoId(value) {
    try {
        const url = new URL(value);

        const hostname = url.hostname.toLowerCase()
            .replace(/^www\./, "")
            .replace(/^m\./, "");

        let videoId = "";

        if (hostname === "youtu.be") {
            videoId = url.pathname.split("/")[1];

        } else if (
            hostname === "youtube.com" ||
            hostname === "youtube-nocookie.com"
        ) {
            if (url.pathname === "/watch") {
                videoId = url.searchParams.get("v");

            } else {
                const parts = url.pathname.split("/").filter(Boolean);

                if (
                    ["embed", "shorts", "live"].includes(parts[0])
                ) {
                    videoId = parts[1];
                }
            }
        }

        return /^[a-zA-Z0-9_-]{11}$/.test(videoId || "")
            ? videoId
            : null;

    } catch (error) {
        return null;
    }
}

// ==========================================
// CREATE PROPERTY VIDEO SECTION
// ==========================================

function createPropertyVideos(videoUrls) {

    if (!Array.isArray(videoUrls) || videoUrls.length === 0) {
        return null;
    }

    const validVideos = videoUrls
        .map(getYouTubeVideoId)
        .filter(Boolean);

    const uniqueVideos = [...new Set(validVideos)];

    if (uniqueVideos.length === 0) {
        return null;
    }

    const section = document.createElement("div");
    section.className = "property-videos";

    const heading = document.createElement("h4");
    heading.textContent = "Property Videos";

    section.appendChild(heading);

    uniqueVideos.forEach((videoId, index) => {

        const wrapper = document.createElement("div");
        wrapper.className = "property-video-wrapper";

        const iframe = document.createElement("iframe");

        iframe.src =
            "https://www.youtube.com/embed/" + videoId;

        iframe.title =
            "Property video " + (index + 1);

        iframe.loading = "lazy";

        iframe.allow =
            "accelerometer; autoplay; clipboard-write; " +
            "encrypted-media; gyroscope; picture-in-picture; web-share";

        iframe.referrerPolicy =
            "strict-origin-when-cross-origin";

        iframe.allowFullscreen = true;

        wrapper.appendChild(iframe);
        section.appendChild(wrapper);
    });

    return section;
}

// ==========================================
// CREATE PROPERTY CARD
// ==========================================

function createPropertyCard(property) {

    const images = Array.isArray(property.images)
        ? property.images
        : [];

    const imageUrl = images.length > 0
        ? images[0]
        : "";

    const card = document.createElement("article");
    card.className = "property-card";

    // PROPERTY IMAGE

    const imageContainer = document.createElement("div");
    imageContainer.className = "property-card-image";

    if (imageUrl) {

        const image = document.createElement("img");

        image.src = imageUrl;
        image.alt = property.title || "Property";
        image.loading = "lazy";

        image.addEventListener("click", () => {

            if (typeof window.openPropertyLightbox === "function") {
                window.openPropertyLightbox(imageUrl);
            }

        });

        imageContainer.appendChild(image);

    } else {

        const noImage = document.createElement("div");

        noImage.className = "property-no-image";
        noImage.textContent = "No property image available";

        imageContainer.appendChild(noImage);
    }

    // PROPERTY STATUS

    const status = document.createElement("span");

    status.className = "property-status";
    status.textContent = property.status || "Available";

    imageContainer.appendChild(status);

    // PROPERTY DETAILS

    const details = document.createElement("div");

    details.className = "property-card-content";

    const title = document.createElement("h3");

    title.textContent =
        property.title || "Untitled Property";

    const type = document.createElement("p");

    type.textContent =
        "Type: " + (property.property_type || "Not specified");

    const location = document.createElement("p");

    location.textContent =
        "Location: " + (property.location || "Not specified");

    const price = document.createElement("h4");

    price.textContent = formatPrice(property.price);

    const description = document.createElement("p");

    description.textContent = property.description || "";

    // PROPERTY VIDEOS

    const videoSection = createPropertyVideos(
        property.youtube_urls
    );

    // BUTTONS

    const buttonContainer = document.createElement("div");

    buttonContainer.className = "property-card-buttons";

    const enquireButton = document.createElement("a");

    enquireButton.className = "btn";

    enquireButton.href =
        "https://wa.me/2347033338724?text=" +
        encodeURIComponent(
            "Assalamu Alaikum. I am interested in " +
            (property.title || "your property") +
            " listed on your website. Please provide more information."
        );

    enquireButton.textContent = "Enquire Now";
    enquireButton.target = "_blank";
    enquireButton.rel = "noopener";

    const detailsButton = document.createElement("button");

    detailsButton.className = "btn";
    detailsButton.type = "button";
    detailsButton.textContent = "View Details";

    detailsButton.addEventListener("click", () => {

        if (typeof window.openPropertyDetails === "function") {

            window.openPropertyDetails(
                property.title || "Property",
                property.status || "Available",
                property.location || "Not specified",
                formatPrice(property.price),
                property.description ||
                    "Contact us for more information.",
                images
            );

        }

    });

    buttonContainer.appendChild(enquireButton);
    buttonContainer.appendChild(detailsButton);

    // ASSEMBLE PROPERTY CARD

    details.appendChild(title);
    details.appendChild(type);
    details.appendChild(location);
    details.appendChild(price);
    details.appendChild(description);

    if (videoSection) {
        details.appendChild(videoSection);
    }

    details.appendChild(buttonContainer);

    card.appendChild(imageContainer);
    card.appendChild(details);

    return card;
}

// ==========================================
// LOAD PUBLIC PROPERTIES
// ==========================================

async function loadPublicProperties() {

    if (!propertyGrid) {
        console.error("Property grid element not found.");
        return;
    }

    propertyGrid.innerHTML = "";

    const loading = document.createElement("p");

    loading.textContent = "Loading available properties...";

    propertyGrid.appendChild(loading);

    const { data, error } = await supabase
        .from("properties")
        .select("*")
        .order("created_at", { ascending: false });

    propertyGrid.innerHTML = "";

    if (error) {

        console.error("Property loading error:", error);

        const message = document.createElement("p");

        message.textContent =
            "Unable to load properties at the moment. Please try again later.";

        propertyGrid.appendChild(message);

        return;
    }

    if (!data || data.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "There are currently no properties available.";

        propertyGrid.appendChild(message);

        return;
    }

    data.forEach(property => {

        propertyGrid.appendChild(
            createPropertyCard(property)
        );

    });
}

// START PROPERTY LOADING

loadPublicProperties();
