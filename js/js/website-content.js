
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


// ==========================================
// GENERAL HELPERS
// ==========================================

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}


// ==========================================
// HOMEPAGE HERO IMAGE
// ==========================================

async function loadHeroImage() {
    const { data, error } = await supabase
        .from("website_settings")
        .select("setting_value")
        .eq("setting_key", "homepage_hero")
        .maybeSingle();

    if (error) {
        console.error("Hero image error:", error);
        return;
    }

    const imageUrl = data?.setting_value?.url;

    if (imageUrl) {
        const hero = document.querySelector(".hero");

        if (hero) {
            hero.style.backgroundImage =
                `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.45)), url("${imageUrl}")`;
        }
    }
}


// ==========================================
// COMPANY OFFICIALS
// ==========================================

async function loadCompanyOfficials() {
    const teamGrid = document.getElementById("teamGrid");

    if (!teamGrid) return;

    const { data, error } = await supabase
        .from("website_team_members")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true });

    if (error) {
        console.error("Officials loading error:", error);
        teamGrid.textContent = "Unable to load company officials.";
        return;
    }

    teamGrid.innerHTML = "";

    if (!data || data.length === 0) {
        teamGrid.textContent =
            "Company officials will be announced soon.";
        return;
    }

    window.companyOfficials = data;

    data.forEach(function (official) {
        const card = createElement("div", "team-card");

        const image = createElement("img", "team-image");
        image.src = official.photo_url || "images/hero.jpg";
        image.alt = official.full_name || "Company official";
        image.loading = "lazy";

        image.addEventListener("click", function () {
            if (typeof window.openTeamImage === "function") {
                window.openTeamImage(image.src);
            }
        });

        const content = createElement("div", "team-content");

        const name = createElement(
            "h3",
            "",
            official.full_name || ""
        );

        const position = createElement(
            "p",
            "team-position",
            official.position || ""
        );

        const biographyButton = createElement(
            "button",
            "biography-button",
            "View Biography"
        );

        biographyButton.type = "button";

        biographyButton.addEventListener("click", function () {
            window.openBiography(official.id);
        });

        content.appendChild(name);
        content.appendChild(position);
        content.appendChild(biographyButton);

        card.appendChild(image);
        card.appendChild(content);

        teamGrid.appendChild(card);
    });
}


// ==========================================
// DYNAMIC OFFICIAL BIOGRAPHY
// ==========================================

window.openBiography = function (officialId) {
    const official = (window.companyOfficials || [])
        .find(item => item.id === officialId);

    if (!official) return;

    document.getElementById("biographyName").textContent =
        official.full_name || "";

    document.getElementById("biographyPosition").textContent =
        official.position || "";

    document.getElementById("biographyText").textContent =
        official.biography || "Biography not available.";

    document.getElementById("biographyImage").src =
        official.photo_url || "images/hero.jpg";

    document.getElementById("biographyPopup").classList.add("show");
};


// ==========================================
// ADVERTISEMENT PHOTO GALLERY
// ==========================================

let advertisementImages = [];
let advertisementImageIndex = 0;

function showAdvertisementPhoto() {
    const image = document.getElementById(
        "advertisementViewerImage"
    );

    if (!image || advertisementImages.length === 0) return;

    image.src = advertisementImages[advertisementImageIndex];

    const counter = document.getElementById(
        "advertisementPhotoCounter"
    );

    if (counter) {
        counter.textContent =
            `${advertisementImageIndex + 1} / ${advertisementImages.length}`;
    }
}


function addAdvertisementGalleryControls() {
    const viewer = document.getElementById(
        "advertisementImageViewer"
    );

    if (!viewer || document.getElementById("advertisementGalleryControls")) {
        return;
    }

    const controls = createElement(
        "div",
        "advertisement-gallery-controls"
    );

    controls.id = "advertisementGalleryControls";

    const previousButton = createElement(
        "button",
        "advertisement-gallery-button",
        "❮"
    );

    previousButton.type = "button";
    previousButton.setAttribute("aria-label", "Previous photograph");

    previousButton.addEventListener("click", function (event) {
        event.stopPropagation();

        if (advertisementImages.length < 2) return;

        advertisementImageIndex =
            (advertisementImageIndex - 1 + advertisementImages.length)
            % advertisementImages.length;

        showAdvertisementPhoto();
    });

    const counter = createElement(
        "span",
        "advertisement-photo-counter"
    );

    counter.id = "advertisementPhotoCounter";

    const nextButton = createElement(
        "button",
        "advertisement-gallery-button",
        "❯"
    );

    nextButton.type = "button";
    nextButton.setAttribute("aria-label", "Next photograph");

    nextButton.addEventListener("click", function (event) {
        event.stopPropagation();

        if (advertisementImages.length < 2) return;

        advertisementImageIndex =
            (advertisementImageIndex + 1) % advertisementImages.length;

        showAdvertisementPhoto();
    });

    controls.appendChild(previousButton);
    controls.appendChild(counter);
    controls.appendChild(nextButton);

    viewer.appendChild(controls);
}


window.openAdvertisementImage = function (imageSource) {
    advertisementImages = [imageSource];
    advertisementImageIndex = 0;

    addAdvertisementGalleryControls();
    showAdvertisementPhoto();

    document.getElementById(
        "advertisementImageViewer"
    ).classList.add("show");
};


// ==========================================
// ADVERTISEMENTS
// ==========================================

async function loadAdvertisements() {
    const advertisementGrid = document.getElementById(
        "advertisementGrid"
    );

    if (!advertisementGrid) return;

    const { data, error } = await supabase
        .from("website_advertisements")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true });

    if (error) {
        console.error("Advertisement loading error:", error);

        advertisementGrid.textContent =
            "Unable to load advertisements.";

        return;
    }

    advertisementGrid.innerHTML = "";

    if (!data || data.length === 0) {
        advertisementGrid.textContent =
            "New advertisements and opportunities will appear here.";
        return;
    }

    data.forEach(function (advertisement) {
        const card = createElement(
            "div",
            "advertisement-card"
        );

        const imageContainer = createElement(
            "div",
            "advertisement-image"
        );

        const images = Array.isArray(advertisement.images)
            ? advertisement.images.filter(Boolean)
            : [];

        if (images.length > 0) {
            const image = createElement("img");

            image.src = images[0];
            image.alt = advertisement.title || "Advertisement";
            image.loading = "lazy";

            image.addEventListener("click", function () {
                advertisementImages = images;
                advertisementImageIndex = 0;

                addAdvertisementGalleryControls();
                showAdvertisementPhoto();

                document.getElementById(
                    "advertisementImageViewer"
                ).classList.add("show");
            });

            imageContainer.appendChild(image);
        }

        const content = createElement(
            "div",
            "advertisement-content"
        );

        const category = createElement(
            "span",
            "advertisement-tag",
            advertisement.category || "ADVERTISEMENT"
        );

        const title = createElement(
            "h3",
            "",
            advertisement.title || ""
        );

        const description = createElement(
            "p",
            "",
            advertisement.description || ""
        );

        const link = createElement(
            "a",
            "advertisement-button",
            "Learn More"
        );

        link.href = advertisement.link_url || "contact.html";

        content.appendChild(category);
        content.appendChild(title);
        content.appendChild(description);
        content.appendChild(link);

        card.appendChild(imageContainer);
        card.appendChild(content);

        advertisementGrid.appendChild(card);
    });
}


// ==========================================
// LOAD HOMEPAGE CONTENT
// ==========================================

async function loadWebsiteContent() {
    await Promise.all([
        loadHeroImage(),
        loadCompanyOfficials(),
        loadAdvertisements()
    ]);
}

loadWebsiteContent();
