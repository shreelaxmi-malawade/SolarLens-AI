
from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from routes.roof_routes import roof_bp
from routes.bill_routes import bill_bp
from routes.assessment_routes import assessment_bp

def create_app():

    app = Flask(__name__)

    # Load configuration settings
    app.config.from_object(Config)

    # Allow requests from the local frontend
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": Config.FRONTEND_ORIGINS
            }
        }
    )

    app.register_blueprint(roof_bp)
    app.register_blueprint(bill_bp)
    app.register_blueprint(assessment_bp)

    @app.get("/")
    def home():
        return jsonify({
            "application": "SolarLens AI",
            "description": (
                "Intelligent rooftop and electricity "
                "bill analysis"
            ),
            "version": "1.0.0",
            "status": "running"
        })

    @app.get("/api/health")
    def health_check():
        return jsonify({
            "status": "healthy",
            "backend": "Flask",
            "device": Config.DEVICE
        }), 200

    @app.errorhandler(413)
    def file_too_large(error):
        return jsonify({
            "success": False,
            "error": "Uploaded file exceeds the 20 MB limit."
        }), 413

    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host=Config.HOST,
        port=Config.PORT,
        debug=Config.DEBUG
    )
