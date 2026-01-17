# SIA Backend - Google Cloud VPS Deployment Guide

This guide provides step-by-step instructions for deploying the SIA Backend application on Google Cloud VPS using Docker.

## 📋 Prerequisites

- Google Cloud VPS instance (Ubuntu 20.04+ recommended)
- Domain name pointing to your VPS IP address
- SSH access to your VPS
- At least 2GB RAM and 20GB storage

## 🚀 Quick Deployment

### 1. Server Setup

```bash
# Connect to your VPS
ssh user@your-server-ip

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Logout and login again for Docker group changes
exit
ssh user@your-server-ip
```

### 2. Deploy Application

```bash
# Clone the repository
git clone <your-repo-url> sia-backend
cd sia-backend

# Copy and configure environment
cp .env.production .env
nano .env  # Edit with your actual values

# Run deployment script
./deploy.sh
```

### 3. Configure Domain (Optional)

```bash
# Set your domain for SSL setup
export DOMAIN=yourdomain.com
./deploy.sh
```

## 📁 File Structure

```
├── dockerfile.deploy          # Production Dockerfile
├── docker-compose.prod.yml    # Production Docker Compose
├── .env.production           # Environment template
├── .dockerignore.deploy      # Docker ignore for deployment
├── deploy.sh                 # Automated deployment script
├── nginx.conf               # Nginx reverse proxy config
└── README.DEPLOYMENT.md     # This file
```

## 🔧 Manual Deployment Steps

If you prefer manual deployment over the automated script:

### Step 1: Environment Configuration

```bash
# Create production environment file
cp .env.production .env

# Edit environment variables
nano .env
```

**Required Environment Variables:**

- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secure JWT secret (256-bit)
- `BETTER_AUTH_SECRET`: Better Auth secret
- `SMTP_*`: Email configuration
- `POSTGRES_PASSWORD`: Database password
- `MONGO_ROOT_PASSWORD`: MongoDB password

### Step 2: Build and Deploy

```bash
# Build and start services
docker-compose -f docker-compose.prod.yml up -d --build

# Check service status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f app
```

### Step 3: Database Setup

```bash
# Run Prisma migrations
docker-compose -f docker-compose.prod.yml exec app pnpm run db:migrate

# Seed database (optional)
docker-compose -f docker-compose.prod.yml exec app pnpm run db:seed
```

### Step 4: SSL Setup (with Nginx)

```bash
# Install Nginx and Certbot
sudo apt install nginx certbot python3-certbot-nginx

# Copy Nginx configuration
sudo cp nginx.conf /etc/nginx/sites-available/sia-backend
sudo ln -s /etc/nginx/sites-available/sia-backend /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com

# Restart Nginx
sudo systemctl restart nginx
```

## 🔍 Monitoring and Management

### Health Checks

```bash
# Application health
curl http://localhost:8000/health

# Service status
docker-compose -f docker-compose.prod.yml ps

# Resource usage
docker stats
```

### Log Management

```bash
# Application logs
docker-compose -f docker-compose.prod.yml logs app

# Database logs
docker-compose -f docker-compose.prod.yml logs postgres

# System logs
sudo journalctl -u sia-backend.service
```

### Backup and Recovery

```bash
# Database backup
docker-compose -f docker-compose.prod.yml exec postgres pg_dump -U postgres sia_backend > backup.sql

# Restore database
docker-compose -f docker-compose.prod.yml exec -T postgres psql -U postgres sia_backend < backup.sql

# File uploads backup
docker-compose -f docker-compose.prod.yml exec app tar -czf /tmp/uploads.tar.gz uploads/
```

## 🛡️ Security Checklist

- [ ] Changed default passwords and secrets
- [ ] Configured firewall (UFW)
- [ ] Set up SSL certificates
- [ ] Enabled automatic security updates
- [ ] Configured log rotation
- [ ] Set up monitoring and alerting
- [ ] Disabled SSH password authentication (use keys only)
- [ ] Configured fail2ban for intrusion prevention

## 🔄 Updates and Maintenance

### Application Updates

```bash
# Pull latest changes
git pull origin main

# Rebuild and deploy
docker-compose -f docker-compose.prod.yml up -d --build

# Clean unused images
docker image prune -f
```

### System Updates

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Update Docker images
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d
```

## 🚨 Troubleshooting

### Common Issues

1. **Port already in use**

   ```bash
   sudo lsof -i :8000
   sudo kill -9 <PID>
   ```

2. **Permission denied**

   ```bash
   sudo chown -R $USER:$USER .
   ```

3. **Database connection failed**

   ```bash
   docker-compose -f docker-compose.prod.yml logs postgres
   ```

4. **Out of disk space**
   ```bash
   docker system prune -a
   ```

### Support

For issues and support:

- Check application logs: `docker-compose logs app`
- Check system resources: `htop`, `df -h`
- Review deployment logs: `/var/log/sia-deploy.log`

## 📞 Contact

- **Project Repository**: [Your Repository URL]
- **Documentation**: [Your Docs URL]
- **Support**: [Your Support Email]

---

**Note**: Replace placeholder values (your-domain.com, passwords, etc.) with your actual configuration values before deployment.
