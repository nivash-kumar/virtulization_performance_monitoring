from flask import Flask, render_template, jsonify
import psutil, platform, time, os, sys

app = Flask(__name__)
STARTED = time.time()

def get_metrics():
    cpu = psutil.cpu_percent(interval=0.25)
    mem = psutil.virtual_memory()
    disk = psutil.disk_usage("/")
    net = psutil.net_io_counters()
    boot = psutil.boot_time()
    return {
        "timestamp": time.strftime("%H:%M:%S"),
        "hostname": platform.node() or "Local host",
        "platform": platform.system() + " " + platform.release(),
        "cpu": round(cpu, 1),
        "ram": round(mem.percent, 1),
        "ram_used": round(mem.used / (1024**3), 2),
        "ram_total": round(mem.total / (1024**3), 2),
        "disk": round(disk.percent, 1),
        "disk_used": round(disk.used / (1024**3), 2),
        "disk_total": round(disk.total / (1024**3), 2),
        "network_sent": round(net.bytes_sent / (1024**2), 2),
        "network_recv": round(net.bytes_recv / (1024**2), 2),
        "uptime": int(time.time() - boot),
        "cores": psutil.cpu_count(logical=True) or 1,
        "processor": platform.processor() or "Not reported by operating system",
        "architecture": platform.machine() or "Unknown",
        "python_version": platform.python_version()
    }

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/metrics")
def metrics():
    try:
        return jsonify({"mode": "LIVE HOST METRICS", "metrics": get_metrics()})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

@app.route("/api/comparison")
def comparison():
    host = get_metrics()
    # Demonstration VM profiles are clearly labelled sample data.
    # Replace these profiles with hypervisor APIs (libvirt/Proxmox/VMware)
    # when real VM telemetry is available.
    return jsonify({
        "host": {"name": "Physical Host", "cpu": host["cpu"], "ram": host["ram"], "disk": host["disk"], "source": "LIVE"},
        "vms": [
            {"name": "VM Alpha (Sample)", "cpu": 34.0, "ram": 58.0, "disk": 42.0, "source": "SAMPLE"},
            {"name": "VM Beta (Sample)", "cpu": 21.0, "ram": 46.0, "disk": 31.0, "source": "SAMPLE"}
        ],
        "notice": "Host values are live. VM Alpha and VM Beta are demonstration values, not measurements from running VMs."
    })

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
