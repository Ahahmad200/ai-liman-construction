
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

const projectsGrid = document.getElementById("projectsGrid");


/* ==========================================
   LOAD PROJECTS FROM SUPABASE
========================================== */

async function loadProjects() {

    if (!projectsGrid) return;

    try {

        const { data, error } = await supabase
            .from("website_projects")
            .select("*")
            .eq("is_published", true)
            .order("display_order", { ascending: true });

        if (error) throw error;

        // Keep the existing HTML project cards
        // until at least one published project exists.

        if (!data || data.length === 0) {
            return;
        }

        projectsGrid.innerHTML = "";

        data.forEach(project => {

            const card = document.createElement("article");
            card.className = "project-card";

            const imageContainer = document.createElement("div");
            imageContainer.className = "project-image";

            const images = Array.isArray(project.images)
                ? project.images
                : [];

            if (images.length > 0) {

                const image = document.createElement("img");

                image.src = images[0];
                image.alt = project.title || "Company project";
                image.loading = "lazy";

                image.addEventListener("click", () => {

                    if (typeof window.openLightbox === "function") {
                        window.openLightbox(image.src);
                    }

                });

                imageContainer.appendChild(image);

            } else {

                const placeholder = document.createElement("div");
                placeholder.className = "project-no-image";
                placeholder.textContent = "Project image coming soon";

                imageContainer.appendChild(placeholder);

            }

            const content = document.createElement("div");
            content.className = "project-content";

            const category = document.createElement("span");
            category.className = "project-category";
            category.textContent = project.category || "Project";

            const title = document.createElement("h3");
            title.textContent = project.title || "Untitled Project";

            const description = document.createElement("p");
            description.textContent =
                project.description || "";

            const info = document.createElement("div");
            info.className = "project-info";

            const location = document.createElement("span");
            location.textContent =
                "📍 Location: " + (project.location || "Not specified");

            const status = document.createElement("span");
            status.textContent =
                "🏗️ Status: " + (project.status || "Not specified");

            info.appendChild(location);
            info.appendChild(status);

            content.appendChild(category);
            content.appendChild(title);
            content.appendChild(description);
            content.appendChild(info);

            card.appendChild(imageContainer);
            card.appendChild(content);

            projectsGrid.appendChild(card);

        });

    } catch (error) {

        console.error("Unable to load projects:", error);

        // Existing project cards remain visible if loading fails.

    }

}


/* ==========================================
   START
========================================== */

loadProjects();
