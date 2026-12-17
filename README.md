# GallopAi

GallopAi is an endpoint defense project built around cooperating host agents, a central control plane, and a web console. Its goal is to help teams move from detecting suspicious activity to taking and verifying a response.

## How it works

- **Host agents** observe process activity on supported Linux systems and carry out scoped response tasks.
- **The control plane** receives events, coordinates agent commands, and connects detections with reasoning services.
- **The web console** presents agent status and security posture, and helps operators review suggested next steps.
- **Elasticsearch** stores event data and supports detection and investigation workflows.

The general workflow is: collect host activity, evaluate it against detections and policy, coordinate a bounded response, and verify the outcome.

## Project source

This repository currently contains this project overview. The implementation and its setup instructions are maintained in the upstream [Gallop repository](https://github.com/Eth007/gallop).
