
import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL =
    "https://ospcafhxywbwhjgvnoxq.supabase.co";

// Use the same existing publishable key
const SUPABASE_ANON_KEY =
    "Psb_publishable_7wjYcysMxhqjMOQu_gptKw_VqEXJY_U";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const propertyGrid =
    document.getElementById("propertyGrid");


// ==========================================
// LOAD PUBLIC PROPERTIES
// ==========================================

async function loadPublicProperties() {

    propertyGrid.textContent =
        "Loading available properties...";

    try {

        const { data, error } = await supabase
            .from("properties")
            .select("*")
            .order("created_at", {
                ascending: false
            });

        if (error) throw error;

        if (!data || data.length === 0) {

            propertyGrid.textContent =
                "No properties are currently available. Please check again later.";

            return;
        }

        propertyGrid.innerHTML = "";

        data.forEach(function(property) {

            const card =
                document.createElement("article");

            card.className = "property-card";

            const images =
                Array.isArray(property.images)
                    ? property.images
                    : [];

            const status =
                (property.status || "AVAILABLE").toUpperCase();

            const price =
                property.price !== null &&
                property.price !== undefined &&
                property.price !== ""
                    ? "₦" + Number(property.price).toLocaleString("en-NG")
                    : "Price available on request";

            // PROPERTY IMAGE

            const imageContainer =
                document.createElement("div");

            imageContainer.className = "property-image";

            if (images.length > 0) {

                const image =
                    document.createElement("img");

                image.src = images[0];
                image.alt = property.title;

                image.addEventListener("click", function() {
                    window.openPropertyLightbox(images[0]);
                });

                imageContainer.appendChild(image);

            } else {

                imageContainer.textContent =
                    "Photograph not available";

            }

            const statusBadge =
                document.createElement("span");

            statusBadge.className = "property-status";
            statusBadge.textContent = status;

            imageContainer.appendChild(statusBadge);

            // PROPERTY INFORMATION

            const content =
                document.createElement("div");

            content.className = "property-content";

            const title =
                document.createElement("h3");

            title.textContent = property.title;

            const location =
                document.createElement("p");

            location.className = "property-location";

            location.textContent =
                "📍 Location: " +
                (property.location || "Not specified");

            const description =
                document.createElement("p");

            description.textContent =
                property.description || "Contact us for details.";

            const details =
                document.createElement("div");

            details.className = "property-details";

            const type =
                document.createElement("span");

            type.textContent =
                "🏠 " + (property.property_type || "Property");

            const priceText =
                document.createElement("span");

            priceText.textContent = price;

            details.append(type, priceText);

            // ENQUIRY BUTTON

            const enquiry =
                document.createElement("a");

            enquiry.href = "contact.html";
            enquiry.className = "btn btn-primary";
            enquiry.textContent = "Enquire Now";

            // VIEW DETAILS BUTTON

            const actions =
                document.createElement("div");

            actions.className = "property-actions";

            const viewButton =
                document.createElement("button");

            viewButton.type = "button";
            viewButton.className = "property-details-btn";
            viewButton.textContent = "View Details";

            viewButton.addEventListener("click", function() {

                window.openPropertyDetails(
                    property.title,
                    status,
                    property.location || "Location not specified",
                    price,
                    property.description || "Contact us for more information.",
                    images
                );

            });

            actions.appendChild(viewButton);

            content.append(
                title,
                location,
                description,
                details,
                enquiry,
                actions
            );

            card.append(
                imageContainer,
                content
            );

            propertyGrid.appendChild(card);

        });

    } catch (error) {

        console.error(
            "Public property loading error:",
            error
        );

        propertyGrid.textContent =
            "Unable to load properties. Please try again later.";

    }
}


// ==========================================
// START PROPERTY LISTINGS
// ==========================================

loadPublicProperties();
