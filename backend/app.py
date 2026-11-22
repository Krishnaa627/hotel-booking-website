import os
from flask import Flask, request, abort
from flask_cors import CORS
from helpers import CustomJSONProvider, error_response

# Import route blueprints
from routes.rooms     import rooms_bp
from routes.customers import customers_bp
from routes.bookings  import bookings_bp
from routes.payments  import payments_bp
from routes.auth      import auth_bp

import config

def create_app():
    # Serve the frontend/ folder as static files
    app = Flask(
        __name__,
        static_folder="../frontend",
        static_url_path=""
    )

    app.secret_key = config.SECRET_KEY

    # Use custom JSON provider to serialize dates and decimals cleanly
    app.json_provider_class = CustomJSONProvider
    app.json = CustomJSONProvider(app)

    # Allow CORS with credentials for local testing
    CORS(app, supports_credentials=True)

    # Register blueprints (each handles a section of /api/ routes)
    app.register_blueprint(rooms_bp)
    app.register_blueprint(customers_bp)
    app.register_blueprint(bookings_bp)
    app.register_blueprint(payments_bp)
    app.register_blueprint(auth_bp)

    # Standard JSON error responses for API routes
    @app.errorhandler(404)
    def handle_not_found(e):
        if request.path.startswith("/api/"):
            return error_response("Resource not found", 404)
        return app.send_static_file("index.html")

    @app.errorhandler(405)
    def handle_method_not_allowed(e):
        if request.path.startswith("/api/"):
            return error_response("Method not allowed", 405)
        return error_response("Method not allowed", 405)

    @app.errorhandler(500)
    def handle_server_error(e):
        return error_response("Internal server error", 500)

    # Catch-all: send any non-API URL to index.html
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        if path.startswith("api/"):
            abort(404)
        # If static file exists, let Flask serve it, otherwise index.html
        if os.path.exists(os.path.join(app.static_folder, path)) and path:
            return app.send_static_file(path)
        return app.send_static_file("index.html")

    return app

if __name__ == "__main__":
    app = create_app()
    app.run(debug=config.DEBUG, port=5000)
