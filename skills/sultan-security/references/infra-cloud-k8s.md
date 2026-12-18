# Reference: Infrastructure, Cloud IAM & Kubernetes Security

## Contents

- Container configuration & Docker security
- Kubernetes pod security & workloads (CIS Benchmark)
- Kubernetes RBAC & service account tokens
- Network segmentation & NetworkPolicies
- Cloud IAM & excessive privilege
- Cloud metadata service (SSRF to IAM)
- Public storage & database exposure

---

## Container Configuration & Docker Security

Review container manifests (`Dockerfile`, `docker-compose.yml`):

### Review Checklist:
1. **Root User Execution**:
   - Containers running as default `root` (UID 0) enable container breakout attacks to achieve root privileges on the host kernel.
   - Remediation: Specify a non-root user (`USER appuser` or `USER 10001:10001`).
2. **Privileged Mode**:
   - `privileged: true` grants the container access to all host devices and disables kernel namespaces.
   - Flag as a Critical finding unless the container is an OS-level virtualization manager.
3. **Linux Capabilities**:
   - Drop all default capabilities and add only required ones:
     ```yaml
     securityContext:
       capabilities:
         drop: ["ALL"]
         add: ["NET_BIND_SERVICE"]
     ```
   - Retaining `CAP_SYS_ADMIN`, `CAP_NET_ADMIN`, or `CAP_SYS_PTRACE` provides immediate host escape vectors.
4. **Read-Only Root Filesystem**:
   - Enforce `readOnlyRootFilesystem: true` to prevent attackers from downloading and executing malicious binaries in `/tmp` or `/app`.
5. **Base Image Pinning**:
   - Base images tagged with `:latest` or floating versions (`node:18`) are non-reproducible. Enforce immutable SHA256 digest pinning: `node:18.20.0@sha256:...`.

---

## Kubernetes Pod Security & Workloads (CIS Benchmark)

Inspect Kubernetes manifests (`Deployment`, `DaemonSet`, `StatefulSet`, `Pod`):

### Review Checklist:
1. **Dangerous Host Access**:
   - `hostPath`: Mounting sensitive host directories (`/`, `/etc`, `/var/run/docker.sock`, `/var/lib/kubelet`) into a pod allows host compromise.
   - `hostPID: true`: Pod processes can see and send signals to all processes running on the host node.
   - `hostNetwork: true`: Pod shares host network namespaces and can listen on host network interfaces.
2. **Privilege Escalation**:
   - `allowPrivilegeEscalation: true` allows child processes to gain more privileges than their parent (e.g. via setuid binaries). Must be set to `false`.
3. **Pod Security Standards (PSS)**:
   - Verify that namespaces enforce the `restricted` or `baseline` Pod Security admission profile.

---

## Kubernetes RBAC & Service Account Tokens

1. **Automount Service Account Token**:
   - By default, Kubernetes mounts a service account JWT into every pod at `/var/run/secrets/kubernetes.io/serviceaccount/token`.
   - If the pod does not need to communicate with the Kubernetes API server, explicitly disable automounting:
     `automountServiceAccountToken: false`.
2. **Overly Permissive RBAC**:
   - Wildcards in Role / ClusterRole definitions (`resources: ["*"]`, `verbs: ["*"]`).
   - Granting standard workloads permission to read `secrets`, create `pods`, or use `impersonate`.
   - Workloads bound to `cluster-admin`.

---

## Network Segmentation & NetworkPolicies

1. **Flat Cluster Network Risk**:
   - By default in Kubernetes, all pods in all namespaces can communicate with all other pods over an unsegmented flat network.
   - If a public-facing web pod is compromised, the attacker can directly connect to internal databases, cache instances, or microservice ports.
2. **Default-Deny Ingress Policy**:
   - Workload namespaces must enforce a default-deny NetworkPolicy, opening ingress/egress only on explicitly required ports to verified pod selectors.

---

## Cloud IAM & Excessive Privilege

Cloud Identity & Access Management (AWS, GCP, Azure) controls access to cloud infrastructure APIs:

### Review Checklist:
1. **Wildcard Actions & Resources**:
   - Anti-pattern: `Action: "s3:*"` or `Action: "*"` on `Resource: "*"`.
   - Remediation: Enforce Principle of Least Privilege. Specify exact API actions (`s3:GetObject`, `s3:PutObject`) on named resource ARNs.
2. **Privilege Escalation Paths**:
   - Permissions allowing an IAM role to create new IAM policies, attach administrator policies, or invoke `iam:PassRole` without constraint.
3. **Permanent Service Account Keys**:
   - Downloading permanent JSON service account keys or AWS long-lived access keys into servers.
   - Remediation: Use IAM Roles for Service Accounts (IRSA / Workload Identity) with temporary OIDC tokens.

---

## Cloud Metadata Service (SSRF to IAM)

1. **AWS IMDSv1 vs IMDSv2**:
   - IMDSv1 (`169.254.169.254/latest/meta-data/iam/security-credentials/`) responds to simple HTTP GET requests without authentication. Any simple SSRF can extract instance temporary credentials.
   - IMDSv2 requires a `PUT` request with an `X-aws-ec2-metadata-token-ttl-seconds` header to obtain a session token before accessing metadata.
   - Enforce IMDSv2 (`HttpTokens: required`) and set `HttpPutResponseHopLimit: 1` on containerized hosts to prevent containers from reaching the host metadata endpoint.

---

## Public Storage & Database Exposure

1. **Cloud Object Storage (S3, GCS, Azure Blob)**:
   - S3 buckets configured with `BlockPublicAcls: false` or public read/write bucket policies.
2. **Database Ports Bound to 0.0.0.0**:
   - Databases (PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch) exposed directly on public IP interfaces without VPN, bastion, or private subnet isolation.
