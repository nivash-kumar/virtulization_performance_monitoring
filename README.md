# Virtualization Performance Monitoring and Comparison System (VPMCS)

A Flask-based academic dashboard for monitoring host CPU, RAM, disk, network traffic and uptime, with a comparison view for host and sample VM profiles.

## Features
- Live host-system metrics using `psutil`
- CPU and RAM trend chart, refreshed every 2 seconds
- Current CPU, memory and disk utilization
- Network sent/received totals
- Host vs VM comparison chart
- Responsive dashboard UI
- Dockerfile and Render deployment configuration

## Important accuracy note
The host metrics are real measurements from the machine/container running this app. The two VM rows are clearly marked SAMPLE demonstration profiles. They are not measurements from actual virtual machines. Real VM telemetry requires access to a hypervisor such as KVM/libvirt, Proxmox, VMware or Hyper-V and suitable permissions/API credentials.

## Run locally
```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```
Open http://127.0.0.1:5000

## Run with Docker
```bash
docker build -t vpmcs .
docker run --rm -p 5000:5000 vpmcs
```
Open http://localhost:5000

## Deploy on Render
1. Create a GitHub repository and upload these project files.
2. Sign in to Render and choose New + -> Web Service.
3. Connect the repository.
4. Render detects `render.yaml`, or set build command `pip install -r requirements.txt` and start command `gunicorn app:app`.
5. Deploy and open the generated URL.

Note: On cloud hosting, the dashboard monitors the Render service's container environment, not your personal laptop or physical hypervisor. Some cloud platforms restrict or virtualize host metrics.

## Suggested future enhancement
Connect a real hypervisor API and replace the sample VM profiles in `/api/comparison` with measured VM telemetry.
