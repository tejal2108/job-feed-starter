
const jobList = document.getElementById("jobList");
const searchInput = document.getElementById("searchInput");
const cityFilter = document.getElementById("cityFilter");
const jobCount = document.getElementById("jobCount");

let allJobs = [];

const cityAliases = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai"
};

function normalizeCity(city) {
    const value = String(city || "").trim().replace(/\s+/g, " ");
    return cityAliases[value.toLowerCase()] ||
        value.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
}

function minYears(experience) {
    const value = String(experience || "").toLowerCase();

    if (value.includes("fresher") || value.includes("intern")) {
        return 0;
    }

    const numbers = value.match(/\d+(?:\.\d+)?/g);

    if (!numbers) return null;

    return Math.min(...numbers.map(Number));
}

function isFresher(job) {
    const years = minYears(job.experience);
    return years !== null && years <= 1;
}

function removeDuplicates(jobs) {
    const seen = new Set();

    return jobs.filter(job => {
        const key = [
            job.company,
            job.title,
            normalizeCity(job.city)
        ].map(value => String(value || "").trim().toLowerCase())
         .join("|");

        if (seen.has(key)) return false;

        seen.add(key);
        return true;
    });
}

function loadCities(jobs) {
    const cities = [...new Set(
        jobs.map(job => normalizeCity(job.city)).filter(Boolean)
    )].sort();

    cities.forEach(city => {
        const option = document.createElement("option");
        option.value = city;
        option.textContent = city;
        cityFilter.appendChild(option);
    });
}

function createJobCard(job) {
    const card = document.createElement("article");
    card.className = "job-card";

    const title = document.createElement("h3");
    title.textContent = job.title || "Untitled role";

    const company = document.createElement("p");
    company.className = "company";
    company.textContent = job.company || "Company not specified";

    const details = document.createElement("p");
    details.className = "job-details";
    details.textContent =
        `${normalizeCity(job.city)} · ${job.experience || "Experience not specified"} · Posted: ${job.posted_on || "Date unavailable"}`;

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "Fresher friendly";

    const apply = document.createElement("a");
    apply.className = "apply-link";
    apply.textContent = "View opportunity →";
    apply.href = job.url || "#";
    apply.target = "_blank";
    apply.rel = "noopener noreferrer";

    card.append(title, company, details, tag, document.createElement("br"), apply);

    return card;
}

function renderJobs() {
    const query = searchInput.value.trim().toLowerCase();
    const selectedCity = cityFilter.value.toLowerCase();

    const filteredJobs = allJobs.filter(job => {
        const matchesSearch =
            String(job.title || "").toLowerCase().includes(query) ||
            String(job.company || "").toLowerCase().includes(query);

        const matchesCity =
            !selectedCity ||
            normalizeCity(job.city).toLowerCase() === selectedCity;

        return matchesSearch && matchesCity;
    });

    jobList.replaceChildren();
    jobCount.textContent = `${filteredJobs.length} jobs found`;

    if (filteredJobs.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent = "No matching jobs found. Try another search or city.";
        jobList.appendChild(message);
        return;
    }

    filteredJobs.forEach(job => {
        jobList.appendChild(createJobCard(job));
    });
}

async function initializeFeed() {
    try {
        const response = await fetch("data/jobs.json");

        if (!response.ok) {
            throw new Error("Unable to load jobs data.");
        }

        const jobs = await response.json();

        allJobs = removeDuplicates(jobs.filter(isFresher))
            .map(job => ({
                ...job,
                city: normalizeCity(job.city)
            }))
            .sort((a, b) =>
                String(b.posted_on || "").localeCompare(
                    String(a.posted_on || "")
                )
            );

        loadCities(allJobs);
        renderJobs();

    } catch (error) {
        console.error(error);
        jobCount.textContent = "Unable to load jobs";

        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent =
            "Could not load jobs. Please run the website using a local server.";
        jobList.replaceChildren(message);
    }
}

searchInput.addEventListener("input", renderJobs);
cityFilter.addEventListener("change", renderJobs);

initializeFeed();
