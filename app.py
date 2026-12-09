from flask import Flask, request, jsonify
from jobfeed.feed import load, search

app = Flask(__name__)


@app.route("/jobs", methods=["GET"])
def get_jobs():

    # Read query parameters
    city = request.args.get("city")
    q = request.args.get("q")

    # Load jobs from JSON
    jobs = load("data/jobs.json")

    # Search jobs
    results = search(
        jobs,
        city=city,
        role_contains=q,
        fresher_only=True
    )

    return jsonify(results)


if __name__ == "__main__":
    app.run(debug=True)
