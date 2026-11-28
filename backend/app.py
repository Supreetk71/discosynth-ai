"""
DiscoSynth AI — Deployable Flask REST API Backend.
Run locally:  python app.py
Run via WSGI: gunicorn -w 2 -b 0.0.0.0:5000 app:app
"""

from flask import Flask, jsonify, request, Response
from flask_cors import CORS
import pandas as pd

from generator import generate_dataset
from classifier import classify_document
from analytics import summarize_dataset
from exporter import dataframe_to_csv_string

app = Flask(__name__)
CORS(app)

# Stateful active synthetic dataset initialized with deterministic seed 2026
ACTIVE_DF = generate_dataset(250, seed=2026)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "service": "discosynth-ai-flask",
        "active_dataset_count": int(len(ACTIVE_DF)),
    })


@app.route("/api/dataset/current", methods=["GET"])
def api_current():
    return jsonify({
        "records": ACTIVE_DF.to_dict(orient="records"),
        "summary": summarize_dataset(ACTIVE_DF),
        "notice": "Synthetic academic dataset. Does not represent genuine legal records.",
    })


@app.route("/api/dataset/summary", methods=["GET"])
def api_summary():
    return jsonify({"summary": summarize_dataset(ACTIVE_DF)})


@app.route("/api/dataset/records/<doc_id>", methods=["GET"])
def api_record_lookup(doc_id: str):
    match = ACTIVE_DF[ACTIVE_DF["Document_ID"].str.upper() == doc_id.strip().upper()]
    if match.empty:
        return jsonify({"error": f"Document {doc_id} not found."}), 404
    rec = match.iloc[0].to_dict()
    scoring = classify_document(
        rec["Document_Type"], bool(rec["Case_Related"]), bool(rec["Privilege_Flag"])
    )
    return jsonify({"record": rec, "scoring": scoring})


@app.route("/api/dataset/generate", methods=["POST"])
def api_generate():
    global ACTIVE_DF
    payload = request.get_json(silent=True) or {}
    count = payload.get("count", 100)
    seed = payload.get("seed")
    try:
        df = generate_dataset(int(count), int(seed) if seed is not None else None)
    except (ValueError, TypeError) as exc:
        return jsonify({"error": str(exc)}), 400

    ACTIVE_DF = df
    return jsonify({
        "records": df.to_dict(orient="records"),
        "summary": summarize_dataset(df),
        "notice": "Synthetic academic dataset. Does not represent genuine legal records.",
    })


@app.route("/api/classify", methods=["POST"])
def api_classify():
    payload = request.get_json(silent=True) or {}
    doc_type = payload.get("Document_Type", "")
    case_related = bool(payload.get("Case_Related", False))
    privilege_flag = bool(payload.get("Privilege_Flag", False))

    result = classify_document(doc_type, case_related, privilege_flag)
    return jsonify(result)


@app.route("/api/dataset/export", methods=["POST"])
def api_export():
    payload = request.get_json(silent=True) or {}
    records = payload.get("records", [])
    if not records:
        return jsonify({"error": "No records supplied for export."}), 400

    df = pd.DataFrame(records)
    csv_text = dataframe_to_csv_string(df)
    return Response(
        csv_text,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=discosynth_legal_metadata.csv"},
    )


@app.route("/api/dataset/download/<fmt>", methods=["GET"])
def api_download(fmt: str):
    if fmt.lower() == "json":
        return Response(
            ACTIVE_DF.to_json(orient="records", indent=2),
            mimetype="application/json",
            headers={"Content-Disposition": "attachment; filename=discosynth_active_dataset.json"},
        )
    return Response(
        dataframe_to_csv_string(ACTIVE_DF),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=discosynth_active_dataset.csv"},
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
