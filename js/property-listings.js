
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

const propertyGrid = document.getElementById("propertyGrid");

function formatPrice(price) {
    if (price === null || price === undefined || price === "") {
        return "Contact us for price";
    }

    return "₦" + Number(price).toLocaleString("en-NG");
}

function createPropertyCard(property) {
    const images = Array.isArray(property.images)
        ? property.images
        : [];

    const imageUrl = images.length > 0
        ? images[0]
        : "";

    const card = document.createElement("article");
    card.className = "property-card";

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

    const status = document.createElement("span");
    status.className = "property-status";
    status.textContent = property.status || "Available";

    imageContainer.appendChild(status);

    const details = document.createElement("div");
    details.className = "property-card-content";

    const title = document.createElement("h3");
    title.textContent = property.title || "Untitled Property";

    const type = document.createElement("p");
    type.textContent = "Type: " + (property.property_type || "Not specified");

    const location = document.createElement("p");
    location.textContent = "Location: " +
        (property.location || "Not specified");

    const price = document.createElement("h4");
    price.textContent = formatPrice(property.price);

    const description = document.createElement("p");
    description.textContent = property.description || "";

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
                property.description || "Contact us for more information.",
                images
            );
        }
    });

    buttonContainer.appendChild(enquireButton);
    buttonContainer.appendChild(detailsButton);

    details.appendChild(title);
    details.appendChild(type);
    details.appendChild(location);
    details.appendChild(price);
    details.appendChild(description);
    details.appendChild(buttonContainer);

    card.appendChild(imageContainer);
    card.appendChild(details);

    return card;
}

async function loadPublicProperties() {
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
        message.textContent = "There are currently no properties available.";
        propertyGrid.appendChild(message);
        return;
    }

    data.forEach(property => {
        propertyGrid.appendChild(createPropertyCard(property));
    });
}

loadPublicProperties();
