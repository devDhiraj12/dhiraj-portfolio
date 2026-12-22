export const profile = {
  name: "Dhiraj Dagabaj",
  firstName: "Dhiraj",
  lastName: "Dagabaj",
  role: "Cloud DevOps Engineer",
  tagline: "I build cloud infrastructure that scales, heals itself and costs less.",
  location: "Pune, Maharashtra",
  email: "dhirajdagabaj0412@gmail.com",
  phone: "+91 9096940153",
  linkedin: "https://www.linkedin.com/in/dhiraj-dagabaj/",
  github: "https://github.com/devDhiraj12",
  photo: "/dhiraj.jpg",
  summary:
    "Cloud DevOps Engineer with 3 years of hands-on experience designing and deploying enterprise infrastructure on AWS. I specialise in Kubernetes orchestration, Terraform automation and CI/CD pipeline design, building highly available multi-tenant SaaS platforms while keeping costs lean and security tight.",
  stats: [
    { value: 3, suffix: "+", label: "Years in DevOps" },
    { value: 15, suffix: "+", label: "AWS services in production" },
    { value: 40, suffix: "+", label: "Tools in my stack" },
    { value: 1, suffix: "", label: "AWS Certification" },
  ],
  experience: [
    {
      role: "Cloud DevOps Engineer",
      company: "QuickInfra Cloud",
      place: "Pune, Maharashtra",
      period: "May 2023 - Present",
      groups: [
        {
          title: "Infrastructure & Cost Optimisation",
          points: [
            "Designed and deployed multi-tenant AWS infrastructure (VPC, EC2, RDS, S3, EKS, ALB, Route53) for production clients.",
            "Cut AWS costs with Reserved Instances, right-sizing, autoscaling policies, Spot Instances and server consolidation.",
            "Architected high-availability RDS with automated failover, read replicas, backups and cross-region DR.",
            "Built secure VPC designs with public/private subnets, SGs, NACLs and NAT gateways for tenant isolation.",
          ],
        },
        {
          title: "IaC & Kubernetes",
          points: [
            "Reusable Terraform modules with remote state and drift detection, reducing provisioning time.",
            "EKS with Helm, Kustomize, Custom Operators, CRDs, RBAC, Network Policies and Pod Security Standards.",
            "Containerised Spring Boot microservices with multi-stage Docker builds, HPA and service mesh.",
            "ECR image scanning, vulnerability management and private registry strategy.",
          ],
        },
        {
          title: "CI/CD & Observability",
          points: [
            "Enterprise CI/CD with Jenkins, GitHub Actions and ArgoCD GitOps, reducing deployment time.",
            "Observability with Prometheus, Grafana, CloudWatch and ELK/EFK structured logging.",
            "Secrets management with AWS Secrets Manager and HashiCorp Vault.",
            "MySQL tuning through schema redesign and indexing, migrations with AWS DMS.",
          ],
        },
        {
          title: "Backend & API",
          points: [
            "Spring Boot REST APIs for infra provisioning with Spring Security, RBAC and Redis sessions.",
            "React and Next.js frontends wired via REST and WebSocket for real-time infra updates.",
          ],
        },
      ],
    },
  ],
  projects: [
    {
      name: "InfraLens",
      kind: "Open-source GitHub Action",
      year: "2025",
      link: "https://github.com/devDhiraj12/infralens",
      description:
        "A GitHub Action that reads Terraform and CloudFormation plans and posts a clean PR comment with resource change summaries, live AWS cost estimates and a security verdict.",
      highlights: [
        "Parses Terraform and CloudFormation plans",
        "Live AWS cost estimates via boto3 Pricing API with fallback tables",
        "HIGH / MEDIUM / LOW security scanning across IAM, S3, RDS, EKS, EC2 and SGs",
        "Blocks CI on HIGH severity findings",
      ],
      stack: ["Python", "boto3", "GitHub Actions", "Terraform", "CloudFormation"],
    },
    {
      name: "Multi-tenant SaaS Platform",
      kind: "QuickInfra Cloud",
      year: "2023 - now",
      link: null,
      description:
        "Production AWS platform hosting many tenants with strict network isolation, HA databases, GitOps delivery and full observability.",
      highlights: [
        "EKS + Helm + ArgoCD GitOps",
        "Cross-region RDS disaster recovery",
        "Prometheus, Grafana and EFK observability",
        "Cost optimised with Spot and RIs",
      ],
      stack: ["AWS", "EKS", "Terraform", "ArgoCD", "Prometheus"],
    },
    {
      name: "Infra Provisioning APIs",
      kind: "QuickInfra Cloud",
      year: "2023 - now",
      link: null,
      description:
        "Spring Boot services that provision cloud infrastructure on demand, with real-time status streamed to a Next.js dashboard over WebSocket.",
      highlights: [
        "Spring Security + RBAC",
        "Redis session management",
        "WebSocket live updates",
        "Multi-tenant DB isolation",
      ],
      stack: ["Java", "Spring Boot", "Redis", "Next.js", "WebSocket"],
    },
  ],
  skills: [
    { group: "Cloud", items: ["AWS EC2", "EKS", "RDS", "S3", "Lambda", "IAM", "VPC", "Route53", "CloudFront", "ALB/NLB", "CloudWatch", "Azure"] },
    { group: "IaC", items: ["Terraform", "CloudFormation", "Ansible"] },
    { group: "Containers", items: ["Kubernetes", "Docker", "Helm", "Kustomize", "Operators", "CRDs"] },
    { group: "CI/CD", items: ["Jenkins", "GitHub Actions", "ArgoCD", "GitOps"] },
    { group: "Observability", items: ["Prometheus", "Grafana", "ELK", "EFK"] },
    { group: "Security", items: ["Vault", "Secrets Manager", "RBAC", "Network Policies"] },
    { group: "Data", items: ["MySQL", "PostgreSQL", "Redis", "AWS DMS"] },
    { group: "Dev", items: ["Java", "Spring Boot", "React", "Next.js", "Python"] },
  ],
  education: {
    degree: "B.Sc. Information Technology",
    school: "Savitribai Phule Pune University",
  },
  certifications: [{ name: "AWS Certified Developer - Associate", year: "2024" }],
  languages: ["English", "Hindi", "Marathi"],
};

export const flatSkills = profile.skills.flatMap((s) => s.items);
