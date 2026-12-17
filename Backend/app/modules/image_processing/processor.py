import io
import json
from pathlib import Path
from typing import Dict, Iterable, Tuple

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError
import torch
from torchvision import transforms


class ImageValidationError(Exception):
    """Raised when an uploaded file fails format, size, or image decoding checks."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class ImageProcessor:
    """Validates uploaded images and applies exact training/evaluation preprocessing."""

    def __init__(self, preprocessing_config_path: Path, allowed_extensions: Iterable[str]):
        self.allowed_extensions = {ext.lower().lstrip(".") for ext in allowed_extensions}
        with open(preprocessing_config_path, "r", encoding="utf-8") as f:
            cfg = json.load(f)

        image_size = cfg.get("image_size", [224, 224])
        if isinstance(image_size, int):
            self.image_size: Tuple[int, int] = (image_size, image_size)
        else:
            self.image_size = (int(image_size[0]), int(image_size[1]))

        self.color_mode = cfg.get("color_mode", "RGB")
        self.mean = cfg.get("mean", [0.485, 0.456, 0.406])
        self.std = cfg.get("std", [0.229, 0.224, 0.225])

        self.transform = transforms.Compose(
            [
                transforms.Resize(self.image_size),
                transforms.ToTensor(),
                transforms.Normalize(mean=self.mean, std=self.std),
            ]
        )

    def validate_filename(self, filename: str) -> None:
        if not filename or "." not in filename:
            raise ImageValidationError("File must have a valid image extension (.jpg, .jpeg, .png, .webp).")
        ext = filename.rsplit(".", 1)[1].lower()
        if ext not in self.allowed_extensions:
            allowed = ", ".join(sorted(self.allowed_extensions))
            raise ImageValidationError(f"Unsupported file type '.{ext}'. Allowed types: {allowed}.")

    def preprocess_and_assess(self, image_bytes: bytes, filename: str = "") -> Tuple[torch.Tensor, Dict[str, float], Image.Image]:
        """Decode image once, validate, compute quality metrics, and return (tensor, quality, rgb_image)."""
        if filename:
            self.validate_filename(filename)

        if not image_bytes:
            raise ImageValidationError("Uploaded file is empty.")

        try:
            with Image.open(io.BytesIO(image_bytes)) as img:
                img.load()
                rgb = ImageOps.exif_transpose(img)
                if rgb.mode != self.color_mode:
                    rgb = rgb.convert(self.color_mode)

            tensor = self.transform(rgb).unsqueeze(0)
            quality = self._assess_rgb_image(rgb)
            return tensor, quality, rgb
        except UnidentifiedImageError as exc:
            raise ImageValidationError("Invalid or corrupted image file. Please upload a valid leaf photo.") from exc
        except OSError as exc:
            raise ImageValidationError("Could not decode image file. Please try another image.") from exc

    def preprocess_bytes(self, image_bytes: bytes, filename: str = "") -> torch.Tensor:
        """Validate raw image bytes, decode to RGB, and return a (1, C, H, W) tensor."""
        tensor, _quality, _rgb = self.preprocess_and_assess(image_bytes, filename=filename)
        return tensor

    @staticmethod
    def _assess_rgb_image(rgb_image: Image.Image) -> Dict[str, float]:
        """Compute lightweight image detail and foliage-color ratios from an already-decoded RGB image."""
        small = rgb_image.resize((128, 128), Image.Resampling.BILINEAR)
        arr = np.asarray(small, dtype=np.float32)

        gray = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
        gx = np.abs(np.diff(gray, axis=1)).mean()
        gy = np.abs(np.diff(gray, axis=0)).mean()
        edge_detail = float(gx + gy)
        pixel_std = float(gray.std())

        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
        green_foliage = (g > r * 0.90) & (g > b * 1.05) & (g > 35.0)
        brown_yellow_lesion = (r > b * 1.15) & (g > b * 1.02) & (r > 50.0) & (r - b > 15.0)
        foliage_ratio = float(np.logical_or(green_foliage, brown_yellow_lesion).mean())

        return {
            "edge_detail": round(edge_detail, 3),
            "pixel_std": round(pixel_std, 3),
            "foliage_ratio": round(foliage_ratio, 4),
        }

    @staticmethod
    def assess_image_quality(image_bytes: bytes) -> Dict[str, float]:
        """Compute lightweight image detail and foliage-color ratios from raw image bytes."""
        with Image.open(io.BytesIO(image_bytes)) as img:
            rgb = ImageOps.exif_transpose(img).convert("RGB")
        return ImageProcessor._assess_rgb_image(rgb)
