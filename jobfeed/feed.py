"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json, re
from urllib.parse import urlsplit, urlunsplit

CITY_ALIASES = {"bangalore": "Bengaluru", "gurgaon": "Gurugram", "delhi": "New Delhi", "navi mumbai": "Mumbai"}

def load(path="data/jobs.json"):
    with open(path) as f:
        return json.load(f)

def normalize_city(city):
    c = city.strip()
    return CITY_ALIASES.get(c.lower(), c.title())

def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    e = experience.lower()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+", e)
    return int(min(map(int,nums))) if nums else None

def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job["experience"])
    return y is not None and y <= 1

def dedupe(jobs):
    seen, out = set(), []

    for j in jobs:
        url = j.get("url", "")
        parts = urlsplit(url)

        clean_url = urlunsplit((
            parts.scheme.lower(),
            parts.netloc.lower(),
            parts.path.rstrip("/"),
            "",
            ""
        ))

        k = (
            j["company"].strip().lower(),
            j["title"].strip().lower(),
            normalize_city(j["city"]).lower(),
            clean_url.lower()
        )

        if k not in seen:
            seen.add(k)
            out.append(j)

    return out

def fresher_feed(jobs):
    return [dict(j, city=normalize_city(j["city"])) for j in dedupe(jobs) if is_fresher(j)]


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Search jobs by city and role, newest first."""

    # Start with fresher jobs or all jobs
    if fresher_only:
        results = fresher_feed(jobs)
    else:
        results = [
            dict(j, city=normalize_city(j["city"]))
            for j in dedupe(jobs)
        ]

    # Filter by city
    if city:
        target_city = normalize_city(city).lower()

        results = [
            j for j in results
            if normalize_city(j["city"]).lower() == target_city
        ]

    # Filter by role/title
    if role_contains:
        query = role_contains.strip().lower()

        results = [
            j for j in results
            if query in j.get("title", "").lower()
        ]

    # Sort newest first using posted_on
    results.sort(
        key=lambda j: j.get("posted_on", ""),
        reverse=True
    )

    return results
