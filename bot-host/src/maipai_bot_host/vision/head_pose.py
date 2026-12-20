"""Head yaw and pitch from five face landmarks, numpy only.

Sign convention: yaw_deg 0 faces the camera; positive yaw turns the person's
nose toward the RIGHT side of the picture. pitch_deg positive tips the nose
up. bearing_deg is where the face box center sits in the camera view,
positive to the right of the picture. Reported yaw is the head yaw in the
camera frame plus bearing_deg, so a person at the picture edge who looks
straight at the camera reads about 0.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
import numpy.typing as npt

from maipai_bot_host.vision.landmarks import FiveLandmarks

# Generic face model in millimeters: right eye, left eye, nose, right mouth
# corner, left mouth corner. x right in the picture when facing the camera,
# y down, z away from the camera; the nose sticks out toward it.
_MODEL = np.array(
    [[-32.0, 0.0, 0.0], [32.0, 0.0, 0.0], [0.0, 35.0, -30.0], [-25.0, 70.0, -5.0], [25.0, 70.0, -5.0]],
    dtype=np.float64,
)

_EYE_SPAN_MM = 64.0  # distance between the two eye points in the model


@dataclass(frozen=True)
class HeadPose:
    """One solved head pose. Angles in degrees."""

    yaw_deg: float
    pitch_deg: float
    face_px: float
    bearing_deg: float


def _rodrigues(rvec: npt.NDArray[np.float64]) -> np.ndarray:
    theta = float(np.linalg.norm(rvec))
    if theta < 1e-12:
        return np.eye(3)
    k = rvec / theta
    K = np.array([[0.0, -k[2], k[1]], [k[2], 0.0, -k[0]], [-k[1], k[0], 0.0]])
    return np.eye(3) + math.sin(theta) * K + (1.0 - math.cos(theta)) * (K @ K)


def _reproject(params: npt.NDArray[np.float64], F: float, w: float, h: float) -> npt.NDArray[np.float64]:
    rot = _rodrigues(params[:3])
    pts = _MODEL @ rot.T + params[3:]
    z = pts[:, 2]
    return np.stack([F * pts[:, 0] / z + w / 2.0, F * pts[:, 1] / z + h / 2.0], axis=1)


def _residual(params: npt.NDArray[np.float64], img: npt.NDArray[np.float64], F: float, w: float, h: float) -> npt.NDArray[np.float64]:
    proj = _reproject(params, F, w, h)
    return (proj - img).ravel()


def _solve_one(
    img: npt.NDArray[np.float64], F: float, w: float, h: float, yaw_start_deg: float
) -> tuple[npt.NDArray[np.float64], float] | None:
    a = math.radians(yaw_start_deg)
    rot0 = np.array(
        [[math.cos(a), 0.0, -math.sin(a)], [0.0, 1.0, 0.0], [math.sin(a), 0.0, math.cos(a)]]
    )
    eye_px = float(np.linalg.norm(img[1] - img[0]))
    depth = _EYE_SPAN_MM * F / eye_px if eye_px > 1e-9 else 600.0
    center_img = img.mean(axis=0)
    center_model = (_MODEL @ rot0.T).mean(axis=0)
    trans0 = np.array(
        [
            (center_img[0] - w / 2.0) * depth / F - center_model[0],
            (center_img[1] - h / 2.0) * depth / F - center_model[1],
            depth - center_model[2],
        ]
    )
    params = np.concatenate([np.array([0.0, -a, 0.0]), trans0])  # rot0 as a rotation vector

    lam = 1e-3
    cost = float(np.sum(_residual(params, img, F, w, h) ** 2))
    eps = 1e-6
    for _ in range(60):
        jacobian = np.empty((10, 6))
        for j in range(6):
            step = np.zeros(6)
            step[j] = eps * max(1.0, abs(params[j]))
            jacobian[:, j] = (_residual(params + step, img, F, w, h) - _residual(params - step, img, F, w, h)) / (2.0 * step[j])
        jtj = jacobian.T @ jacobian
        jtr = jacobian.T @ _residual(params, img, F, w, h)
        improved = False
        for _ in range(8):
            try:
                delta = np.linalg.solve(jtj + lam * np.diag(np.diag(jtj) + 1e-12), -jtr)
            except np.linalg.LinAlgError:
                lam *= 10.0
                continue
            new_params = params + delta
            new_cost = float(np.sum(_residual(new_params, img, F, w, h) ** 2))
            if np.isfinite(new_cost) and new_cost < cost:
                params, cost = new_params, new_cost
                lam = max(lam / 3.0, 1e-9)
                improved = True
                break
            lam *= 10.0
        if not improved or cost < 1e-6:
            break
    if not np.isfinite(cost):
        return None
    return params, cost


def head_pose(face: FiveLandmarks, frame_w: int, frame_h: int, hfov_deg: float) -> HeadPose | None:
    """Solve the pose of the generic five-point face model against `face`.

    Returns None when the face box is narrower than 40 pixels, the landmarks
    are degenerate, or the solve does not converge. Never raises.
    """
    try:
        bx, by, bw, bh = face.bbox
        if bw < 40.0:
            return None
        img = face.as_points()
        if not np.all(np.isfinite(img)):
            return None
        if float(np.linalg.norm(img[1] - img[0])) < 1e-9:
            return None
        if float(np.linalg.norm(img[4] - img[3])) < 1e-9:
            return None

        f = (frame_w / 2.0) / math.tan(math.radians(hfov_deg) / 2.0)
        best: tuple[npt.NDArray[np.float64], float] | None = None
        for yaw_start in (-60.0, 0.0, 60.0):
            result = _solve_one(img, f, frame_w, frame_h, yaw_start)
            if result is not None and (best is None or result[1] < best[1]):
                best = result
        if best is None:
            return None
        params, cost = best
        if cost >= 1e-6 * max(1.0, float(np.sum((img - img.mean(axis=0)) ** 2))) and cost > 25.0:
            return None

        rot = _rodrigues(params[:3])
        pitch = math.degrees(math.asin(max(-1.0, min(1.0, -rot[2, 1]))))
        yaw = math.degrees(math.atan2(rot[2, 0], rot[2, 2]))
        bearing = math.degrees(math.atan((bx + bw / 2.0 - frame_w / 2.0) / f))
        return HeadPose(
            yaw_deg=max(-90.0, min(90.0, yaw + bearing)),
            pitch_deg=pitch,
            face_px=bw,
            bearing_deg=bearing,
        )
    except Exception:
        return None