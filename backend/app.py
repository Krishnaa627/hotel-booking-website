from flask import Flask
from flask_cors import CORS

# Import all route blueprints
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
        static_folder="../frontend",   # where HTML/CSS/JS lives
        static_url_path=""             # serve from root URL "/"
    )

    app.secret_key = config.SECRET_KEY

    # Allow requests from any origin during development
    CORS(app)

    # Register blueprints (each blueprint owns a group of /api/ routes)
    app.register_blueprint(rooms_bp)
    app.register_blueprint(customers_bp)
    app.register_blueprint(bookings_bp)
    app.register_blueprint(payments_bp)
    app.register_blueprint(auth_bp)

    # Catch-all: send any non-API URL to index.html
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        # If the path is for an API route, let the blueprint handle it
        if path.startswith("api/"):
            from flask import abort
            abort(404)
        return app.send_static_file("index.html")

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=config.DEBUG, port=5000)
