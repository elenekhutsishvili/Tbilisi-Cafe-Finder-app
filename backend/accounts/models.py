from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models
from django.utils import timezone

class Role(models.Model):
    role_id = models.AutoField(primary_key=True)
    role_name = models.CharField(max_length=50, unique=True)

    class Meta:
        managed = False
        db_table = "roles"

    def __str__(self):
        return self.role_name


class UserManager(BaseUserManager):


    def get_by_natural_key(self, email):
        return self.get(email__iexact=email)


    def create_user(self, email, full_name, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")

        email = self.normalize_email(email)
        user = self.model(
            email=email,
            full_name=full_name,
            role_id=1,
            created_at=timezone.now(),
            **extra_fields,
        )

        if password:
            user.set_password(password)
        else:
            raise ValueError("Password is required")

        user.save(using=self._db)
        return user

    def create_superuser(self, email, full_name, password=None, **extra_fields):
        user = self.create_user(
            email=email,
            full_name=full_name,
            password=password,
            **extra_fields,
        )
        user.role_id = 2
        user.save(using=self._db)
        return user


class User(AbstractBaseUser):
    user_id = models.AutoField(primary_key=True)
    full_name = models.CharField(max_length=100)
    email = models.EmailField(max_length=255, unique=True)
    password = models.CharField(
        max_length=255,
        db_column="password_hash",
    )
    role = models.ForeignKey(
        Role,
        on_delete=models.DO_NOTHING,
        db_column="role_id",
        default=1,
        related_name="users",
    )
    created_at = models.DateTimeField(auto_now_add=False)
    is_active = models.BooleanField(default=True)
    inactive_since = models.DateTimeField(null=True, blank=True)

    # The existing users table does not contain Django's last_login column.
    last_login = None

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        managed = False
        db_table = "users"

    @property
    def is_staff(self):
        return self.role_id == 2

    @property
    def is_superuser(self):
        return self.role_id == 2

    def has_perm(self, permission, obj=None):
        return self.is_active and self.is_staff

    def has_module_perms(self, app_label):
        return self.is_active and self.is_staff

    def get_full_name(self):
        return self.full_name

    def __str__(self):
        return self.email

class ModeratorRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    request_id = models.AutoField(primary_key=True)

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="moderator_requests",
        db_column="user_id",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    reason = models.TextField(blank=True, default="")

    requested_at = models.DateTimeField(auto_now_add=True)

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_moderator_requests",
        db_column="reviewed_by_user_id",
    )

    class Meta:
        db_table = "moderator_requests"
        ordering = ["-requested_at"]
class EmailVerification(models.Model):
    verification_id = models.AutoField(primary_key=True)

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="email_verification",
        db_column="user_id",
    )

    token_hash = models.CharField(
        max_length=64,
        unique=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    expires_at = models.DateTimeField()

    verified_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "email_verifications"
