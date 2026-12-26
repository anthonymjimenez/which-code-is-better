"""Rebuild the Field Guide cast from the round-eight rigged GLBs.
python3 render/field_cast.py /path/to/pack/img/crew3
Preserve every clip, joint and inverse bind matrix. Coordinates here are glTF, +Y up.
"""

import json
import struct
import sys
from math import cos, pi, sin, sqrt
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
HEIGHT = dict(jo=0.95, marcus=1.04, sana=0.98, okafor=1.03, priya=1.01)
INK, CREAM, GOLD, CORAL, BLUE = "291c29", "fff2cf", "ffc154", "f05b43", "28538a"
SHAPES = [
    "open",
    "smile",
    "frown",
    "oh",
    "wide",
    "blink",
    "browUp",
    "browDown",
    "tilt",
    "glanceL",
    "glanceR",
]


def rgb(s):
    return (np.array([int(s[i : i + 2], 16) for i in (0, 2, 4)]) / 255) ** 2.2


class Rig:
    def __init__(self, path):
        data = path.read_bytes()
        n = struct.unpack_from("<I", data, 12)[0]
        g = self.g = json.loads(data[20 : 20 + n])
        self.raw = data[28 + n :]
        self.nodes = {x["name"]: x for x in g["nodes"]}
        self.joints = [g["nodes"][j]["name"] for j in g["skins"][0]["joints"]]
        self.body = g["meshes"][0]["primitives"][0]
        self.parts = []
        self.mat = "head"
        self.k = HEIGHT.get(path.stem, 1)
        self.who = path.stem
        self.data = {}

    def read(self, i):
        a = self.g["accessors"][i]
        offset = self.g["bufferViews"][a["bufferView"]].get("byteOffset", 0) + a.get(
            "byteOffset", 0
        )
        cols = 1 if a["type"] == "SCALAR" else int(a["type"][-1])
        return (
            np.frombuffer(
                self.raw,
                {5126: "<f4", 5123: "<u2", 5121: "u1", 5125: "<u4"}[a["componentType"]],
                a["count"] * cols,
                offset,
            )
            .reshape(-1, cols)
            .copy()
        )

    def put(self, i, arr, ctype=5126, bounds=False):
        g = self.g
        if i is None:
            i = len(g["accessors"])
            g["accessors"].append({})
        arr = arr.astype({5126: "<f4", 5123: "<u2", 5121: "u1", 5125: "<u4"}[ctype])
        a = g["accessors"][i]
        a.clear()
        a.update(
            count=len(arr),
            componentType=ctype,
            type="SCALAR" if arr.ndim == 1 else "VEC" + str(arr.shape[1]),
        )
        if bounds:
            a.update(min=arr.min(0).tolist(), max=arr.max(0).tolist())
        self.data[i] = arr.tobytes()
        return i

    def save(self, path):
        g = self.g
        # Discard replaced meshes and unused UV streams. Animation samplers are copied byte for byte.
        refs = []

        def ref(o, key):
            refs.append((o, key, o[key]))

        for skin in g["skins"]:
            ref(skin, "inverseBindMatrices")
        for anim in g["animations"]:
            for s in anim["samplers"]:
                ref(s, "input")
                ref(s, "output")
        for mesh in g["meshes"]:
            for prim in mesh["primitives"]:
                ref(prim, "indices")
                for attrs in [prim["attributes"], *prim.get("targets", [])]:
                    for key in attrs:
                        ref(attrs, key)
        access = []
        views = []
        blob = bytearray()
        byid = {}
        for o, key, i in refs:
            if i not in byid:
                a = g["accessors"][i].copy()
                if i in self.data:
                    b = self.data[i]
                else:
                    v = g["bufferViews"][a["bufferView"]]
                    off = v.get("byteOffset", 0)
                    b = self.raw[off : off + v["byteLength"]]
                a["bufferView"] = len(views)
                byid[i] = len(access)
                access.append(a)
                views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(b)))
                blob.extend(b)
                blob.extend(bytes(-len(blob) % 4))
            o[key] = byid[i]
        g.update(
            bufferViews=views, accessors=access, buffers=[dict(byteLength=len(blob))]
        )
        doc = json.dumps(g, separators=(",", ":")).encode()
        doc += b" " * (-len(doc) % 4)
        path.write_bytes(
            struct.pack(
                "<4sIII4s", b"glTF", 2, 28 + len(doc) + len(blob), len(doc), b"JSON"
            )
            + doc
            + struct.pack("<I4s", len(blob), b"BIN\0")
            + blob
        )

    def oval(self, at, size, col, angle=0, segments=16):
        # Smooth ellipsoid, tilted in the picture plane.
        t = np.linspace(0, 2 * pi, segments, endpoint=False)
        u = np.linspace(-pi / 2, pi / 2, 11)[:, None]
        xyz = np.stack(
            [np.cos(u) * np.cos(t), np.sin(u) * np.ones_like(t), np.cos(u) * np.sin(t)],
            -1,
        ).reshape(-1, 3)
        rot = np.array(
            [[cos(angle), sin(angle), 0], [-sin(angle), cos(angle), 0], [0, 0, 1]]
        )
        normal = xyz / size @ rot
        normal /= np.linalg.norm(normal, axis=1)[:, None]
        indices = []
        for i in range(10 * segments):
            j = i + 1 if (i + 1) % segments else i + 1 - segments
            indices.extend([i, i + segments, j, j, i + segments, j + segments])
        self.parts.append(
            (self.k * (at + xyz * size @ rot), normal, rgb(col), self.mat, indices)
        )

    def add_body(self):
        p = self.body
        attrs = p["attributes"]
        pts = self.read(attrs["POSITION"])
        ind = self.read(p["indices"]).ravel()
        n = self.read(attrs["NORMAL"])
        joints = self.read(attrs["JOINTS_0"])
        weights = self.read(attrs["WEIGHTS_0"])
        col = self.read(attrs["COLOR_0"]) / 65535
        pts /= self.k
        human = self.who not in ("wick", "pim", "hab", "biscuit")
        for i, bone in enumerate(self.joints):
            mask = joints[:, 0] == i
            v = pts[mask]
            if self.who in ("hab", "biscuit"):
                continue
            if bone == "head":
                v = (v - [0, self.cy, 0]) * self.scale + [0, self.cy + self.rise, 0]
                # Wider swept hair, shorter round bob. Keep goggles well above the eyes.
                if self.who in ("jo", "you1"):
                    ends = (abs(v[:, 0]) > 0.185) & (v[:, 1] < 1.57)
                    v[ends, 0] *= 0.94
                if self.who == "pim":
                    top = v[:, 1] > 1.24
                    v[top, 1] = 1.24 + (v[top, 1] - 1.24) * 0.63
                    v[top, 0] *= 1 + np.clip((v[top, 1] - 1.24) * 2, 0, 0.36)
                if self.who == "wick":
                    v[:, 0] += np.maximum(v[:, 1] - 1.25, 0) ** 2 * 0.86
            elif human:
                if bone in ("spine", "chest", "hips"):
                    v[:, 0] *= dict(jo=1.15, marcus=1.08, okafor=1.12).get(
                        self.who, 1.04
                    )
                    v[:, 2] *= 1.1
                if bone.startswith(
                    ("forearm", "upper_arm", "hand", "foot", "shin", "thigh")
                ):
                    s = 1 if bone.endswith("L") else -1
                    center = (
                        0.09
                        if bone.startswith(("foot", "shin", "thigh"))
                        else np.mean(v[:, 0]) * s
                        if len(v)
                        else 0
                    )
                    v[:, 0] = (v[:, 0] - s * center) * 1.17 + s * center
                    v[:, 2] *= 1.23
                if bone.startswith("foot"):
                    v[:, 1] *= 1.16
                if bone == "neck":
                    v[:, 1] += np.maximum(v[:, 1] - 1.34, 0) * 0.5
            elif self.who == "pim":
                v[:, 0] *= 0.95
            pts[mask] = v
        pts *= self.k
        indices = [ind]
        N = len(pts)
        for v, _, _, _, tri in self.parts:
            indices.append(np.array(tri) + N)
            N += len(v)

        def append(old, fn):
            return np.concatenate(
                [old]
                + [
                    np.broadcast_to(fn(*part), (len(part[0]), old.shape[1]))
                    for part in self.parts
                ]
            )

        pts = append(pts, lambda v, *_: v)
        n = append(n, lambda v, n, *_: n)
        col = append(col, lambda v, n, c, *_: [*c, 1])
        joints = append(joints, lambda v, n, c, b, _: [self.joints.index(b), 0, 0, 0])
        weights = append(weights, lambda *_: [1.0, 0, 0, 0])
        attrs.pop("TEXCOORD_0", None)
        self.put(attrs["POSITION"], pts, bounds=True)
        self.put(attrs["NORMAL"], n)
        self.put(attrs["COLOR_0"], np.rint(col * 65535), 5123)
        self.g["accessors"][attrs["COLOR_0"]]["normalized"] = True
        self.put(attrs["JOINTS_0"], joints, 5121)
        self.put(attrs["WEIGHTS_0"], weights)
        self.put(p["indices"], np.concatenate(indices), 5125 if N > 65535 else 5123)

    def accessories(self):
        dot = self.oval
        who = self.who
        # Pins, collars and tools are geometry, so the silhouettes also read in profile.
        if who == "hab":
            dot((0, 1.02, 0.024), (0.186, 0.14, 0.127), "cfdbd9")
            dot((0, 1.02, 0.103), (0.157, 0.107, 0.068), "102a39")
            for s in (-1, 1):
                dot((0.172 * s, 1.02, 0), (0.026, 0.063, 0.071), CORAL)
                self.mat = "chest"
                dot((0.163 * s, 0.72, 0), (0.056, 0.055, 0.051), "afe2e3")
                self.mat = "head"
            return
        if who == "biscuit":
            return
        if who in ("wick", "pim"):
            self.mat = "chest"
            for s in [-1, 1]:
                dot(
                    (s * 0.167, 0.56, 0),
                    (0.076, 0.073, 0.067),
                    "864de0" if who == "wick" else "50bc4d",
                )
            dot(
                (0, 0.705, 0),
                (0.142, 0.053, 0.119),
                "543492" if who == "wick" else "207a50",
            )
            dot((0, 0.748, 0), (0.117, 0.041, 0.104), CREAM)
            self.mat = "spine"
            if who == "wick":
                for s in (-1, 1):
                    dot(
                        (s * 0.065, 0.592, 0.16), (0.069, 0.034, 0.032), GOLD, -s * 0.32
                    )
                dot((0, 0.592, 0.183), (0.035, 0.034, 0.025), "c84232")
                dot((0.094, 0.444, 0.194), (0.057, 0.071, 0.013), CREAM, -0.15)
                dot((0.094, 0.459, 0.207), (0.036, 0.012, 0.006), BLUE, -0.15)
            else:
                dot((0, 0.366, 0.212), (0.269, 0.018, 0.015), "603938", 0.92)
                dot((-0.131, 0.236, 0.171), (0.109, 0.085, 0.052), "ae5125", 0.08)
                dot((-0.131, 0.263, 0.219), (0.103, 0.034, 0.018), "ec8b36", 0.08)
                dot((-0.131, 0.244, 0.235), (0.015, 0.014, 0.008), GOLD)
                self.mat = "head"
                dot((-0.242, 1.066, 0.08), (0.015, 0.174, 0.016), GOLD, 0.29)
                dot((-0.294, 1.236, 0.08), (0.016, 0.023, 0.017), CORAL, 0.29)
            return
        if who in ("sana", "you3"):
            for s in [-1, 1]:
                dot(
                    (s * 0.146, 1.714, -0.009), (0.055, 0.083, 0.113), "241b19", s * 0.3
                )
        if who in ("jo", "you1"):
            for s in (-1, 1):
                dot(
                    (s * 0.171, 1.541, -0.002),
                    (0.08, 0.084, 0.103),
                    "893827" if who == "jo" else "2b1e1c",
                    s * 0.42,
                )
            if who == "jo":
                dot((-0.117, 1.792, 0.071), (0.125, 0.039, 0.052), CORAL, 0.35)
                dot((-0.164, 1.817, 0.081), (0.052, 0.086, 0.038), CORAL, 0.6)
                dot((-0.101, 1.823, 0.09), (0.044, 0.067, 0.034), CORAL, -0.5)
                dot((-0.135, 1.784, 0.113), (0.035, 0.035, 0.025), CREAM)
        if who in ("marcus", "you2"):
            dot(
                (0, 1.467, 0.089),
                (0.136, 0.061, 0.068),
                "ad502d" if who == "marcus" else "392625",
            )
            for s in [-1, 1]:
                dot(
                    (s * 0.096, 1.51, 0.068),
                    (0.077, 0.052, 0.069),
                    "ad502d" if who == "marcus" else "392625",
                    s * 0.45,
                )
        if who == "okafor":
            dot((0, 1.78, -0.005), (0.214, 0.096, 0.187), "251a20", 0.02)
            dot((-0.095, 1.803, 0.103), (0.121, 0.08, 0.077), "251a20", 0.24)
            for s in (-1, 1):
                dot((s * 0.19, 1.689, 0.055), (0.023, 0.056, 0.05), "d7c0a3")
                dot((s * 0.03, 1.568, 0.188), (0.038, 0.012, 0.009), INK, -s * 0.22)
        if who in ("sana", "you3"):
            dot(
                (0, 1.832, -0.022),
                (0.143, 0.025, 0.14),
                "61cfc1" if who == "sana" else CORAL,
            )
            if who == "sana":
                for s in (-1, 1):
                    dot((s * 0.195, 1.538, 0.025), (0.021, 0.041, 0.028), GOLD)
        self.mat = "chest"
        if who in ("okafor", "marcus", "you2", "you4", "you3", "you1", "priya"):
            for s in (-1, 1):
                dot((s * 0.052, 1.333, 0.084), (0.067, 0.026, 0.023), CREAM, s * 0.47)
            if who == "okafor":
                for i in range(3):
                    dot(
                        (0.122, 1.24 - 0.023 * i, 0.139),
                        (0.045, 0.007, 0.008),
                        GOLD,
                        0.18,
                    )
            else:
                for i in range(3):
                    dot((0, 1.234 - 0.067 * i, 0.134), (0.012, 0.012, 0.009), GOLD)
        if who == "sana":
            dot((-0.094, 1.238, 0.142), (0.065, 0.064, 0.012), CREAM)
            dot((-0.094, 1.238, 0.156), (0.046, 0.014, 0.008), CORAL)
            dot((-0.094, 1.238, 0.156), (0.014, 0.046, 0.008), CORAL)
        if who == "jo":
            for s in (-1, 1):
                dot((s * 0.088, 1.272, 0.129), (0.018, 0.075, 0.012), CREAM, s * -0.34)
            dot((0, 1.154, 0.149), (0.034, 0.035, 0.007), CORAL)
            dot((0.012, 1.193, 0.151), (0.026, 0.009, 0.006), "397450", 0.5)

    def portrait(self, shape=""):
        # Ink follows the curved face. All expressions share topology and can blend.
        who = self.who
        alien = who in ("wick", "pim", "biscuit", "hab")
        pos = []
        colours = []
        indices = []
        rx, ry, rz = (
            np.array([0.267, 0.248, 0.237] if alien else [0.138, 0.166, 0.136])
            * self.scale
        )

        def project(x, y, d):
            t = 0 if alien else max(0, -y)
            depth = sqrt(max(0.02, 1 - (x / (1 - 0.17 * t**1.6)) ** 2 - y * y)) * (
                1 - 0.10 * t
            )
            if who == "hab":
                return [0.157 * x, 1.02 + y * 0.107, 0.103 + depth * 0.068 + d]
            if who == "biscuit":
                return [0.154 * x, 0.48 + y * 0.131, 0.288 + depth * 0.13 + d]
            return [rx * x, self.cy + self.rise + y * ry, depth * rz + d]

        def strip(path, color, d=0.006, steps=18):
            begin = len(pos)
            for j in range(steps + 1):
                t = j * 2 / steps - 1
                for sign in [-1, 1]:
                    x, y = path(t, sign)
                    pos.append(project(x, y, d))
                    colours.append(color)
                if j:
                    i = begin + 2 * j
                    indices.extend([i - 2, i, i + 1, i - 2, i + 1, i - 1])

        def dot(x, y, w, h, c, d, slant=0):
            strip(
                lambda t, s: (
                    x + w * t,
                    y + h * s * sqrt(max(0, 1 - t * t)) + slant * t,
                ),
                c,
                d,
            )

        blush = {
            "sana": "bc6251",
            "okafor": "c86c4c",
            "pim": "ff935f",
            "wick": "f777a1",
            "you3": "bd5945",
        }.get(who, "ec8d71")
        low = who in ("marcus", "sana", "okafor")
        for side in [-1, 1]:
            x = side * (0.413 if alien else 0.36)
            y = -0.012 if alien else -0.02
            dx = {"glanceL": -0.047, "glanceR": 0.047}.get(shape, 0)
            w, h = (0.129, 0.181) if alien else (0.093, 0.134)
            if low:
                h *= 0.85
            if who not in ("hab", "biscuit"):
                dot(side * 0.545, -0.216, 0.106, 0.048, blush, 0.005)
            if who == "biscuit":
                y = 0.105
                h = 0.146
                for j in range(2):
                    strip(
                        lambda t, s: (
                            side * (0.653 + t * 0.224),
                            -0.19 - j * 0.119 + 0.044 * t + s * 0.014,
                        ),
                        "6a351c",
                        0.006,
                    )
            if who == "hab":
                h = 0.232
                w = 0.099
            if who in ("jo", "you1", "pim"):
                for j in range(3):
                    dot(
                        side * (0.49 + j * 0.055),
                        -0.2 - 0.024 * (j % 2),
                        0.014,
                        0.014,
                        "9b4736",
                        0.008,
                    )
            if shape == "blink":
                h = 0.016
            dot(x + dx, y, w, h, "81ffe1" if who == "hab" else INK, 0.009)
            dot(
                x + dx - w * 0.25,
                y + h * 0.4,
                w * 0.31,
                h * 0.22,
                CREAM,
                0.006 if shape == "blink" else 0.012,
            )
            if who in ("jo", "sana", "you3", "you1", "priya", "you4"):
                strip(
                    lambda t, s: (
                        x + dx + w * (t + 1) * 0.72 * side,
                        y + h * (0.47 + 0.30 * t + 0.25 * s),
                    ),
                    INK,
                    0.010,
                    8,
                )
            if who in ("hab", "biscuit"):
                continue
            by = (
                0.225
                + (0.045 if alien else 0)
                + {"browUp": 0.1, "browDown": -0.08}.get(shape, 0)
            )
            a = -0.016 * side + (0.042 if who in ("wick", "jo", "marcus") else 0)
            if shape == "tilt":
                a -= 0.106 * side
            strip(
                lambda t, s: (
                    x + 0.142 * t,
                    by + t * a - 0.04 * t * t + s * 0.034 * sqrt(max(0, 1 - t * t)),
                ),
                INK,
                0.008,
            )
            if who == "you2":
                strip(
                    lambda t, s: (
                        x + (0.261 + 0.019 * s) * cos(pi * t),
                        y + (0.219 + 0.016 * s) * sin(pi * t),
                    ),
                    INK,
                    0.017,
                    40,
                )
        if who == "you2":
            strip(
                lambda t, s: (0.11 * t, 0.02 + 0.018 * s - 0.025 * t * t),
                INK,
                0.016,
                10,
            )
        if not alien:
            dot(
                0,
                -0.153,
                0.047,
                0.027,
                "844134" if who in ("sana", "okafor", "you3") else "b9654e",
                0.007,
                -0.012,
            )
        if who == "biscuit":
            for s in [-1, 1]:
                strip(
                    lambda t, b: (
                        s * (t + 1) * 0.076,
                        -0.36 + 0.032 * t * t + b * 0.018,
                    ),
                    INK,
                    0.04,
                )
            return np.array(pos), colours, indices
        width = 0.203 if who in ("jo", "pim", "wick") else 0.155
        width *= dict(wide=1.34, oh=0.45, open=0.92, smile=1.25).get(shape, 1)
        height = dict(open=0.114, oh=0.1, wide=0.05, smile=0.039).get(shape, 0.024)
        bend = dict(oh=0.01, frown=-0.078, smile=0.111).get(
            shape, 0.053 if not low else 0.038
        )
        center = -0.388 if who == "okafor" else -0.319 if not alien else -0.35
        strip(
            lambda t, s: (
                t * width,
                center + bend * t * t + s * height * sqrt(max(0, 1 - t * t)),
            ),
            ("7ff8e0" if who == "hab" else INK),
            0.013,
            24,
        )
        return np.array(pos) * self.k, colours, indices

    def make(self):
        alien = self.who in ("wick", "pim")
        self.cy = 1.02 if alien else 1.585
        self.rise = 0.02 if alien else 0.035
        self.scale = {
            "jo": [1.52, 1.28, 1.4],
            "marcus": [1.52, 1.31, 1.41],
            "sana": [1.39, 1.33, 1.34],
            "okafor": [1.55, 1.3, 1.4],
            "wick": [1.06, 1.10, 1.07],
            "pim": [1.22, 0.99, 1.1],
        }.get(self.who, [1.44, 1.28, 1.36])
        self.accessories()
        self.add_body()
        g = self.g
        if self.who == "hab":
            self.nodes["screen"]["name"] = "mouth"
            g["meshes"][-1]["name"] = "mouth"
        for node in g["nodes"]:
            if node.get("name") == "mouth":
                node["mesh"] = 1
            elif node.get("mesh", 0) > 0:
                del node["mesh"], node["skin"]
        g["meshes"] = [g["meshes"][0], g["meshes"][-1]]
        m = g["meshes"][1]
        p = m["primitives"][0]
        pos, col, tri = self.portrait()
        count = len(pos)
        normal = pos / self.k - [0, self.cy + self.rise, 0]
        normal /= np.linalg.norm(normal, axis=1)[:, None]
        attrs = p["attributes"]
        attrs.pop("TEXCOORD_0", None)
        self.put(attrs["NORMAL"], normal)
        self.put(attrs["POSITION"], pos, bounds=True)
        self.put(attrs["COLOR_0"], np.array([[*rgb(c), 1] for c in col]))
        self.put(
            attrs["JOINTS_0"],
            np.tile([self.joints.index("head"), 0, 0, 0], (count, 1)),
            5121,
        )
        self.put(attrs["WEIGHTS_0"], np.tile([1.0, 0, 0, 0], (count, 1)))
        self.put(p["indices"], np.array(tri), 5123)
        p["targets"] = [
            {"POSITION": self.put(None, self.portrait(s)[0] - pos, bounds=True)}
            for s in SHAPES
        ]
        m.update(weights=[0] * len(SHAPES), extras=dict(targetNames=SHAPES))
        g["materials"][p["material"]] = dict(
            name="Ink",
            doubleSided=True,
            pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1),
        )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Expected the original round-eight pack/img/crew3 directory.")
    source = Path(sys.argv[1]).resolve()
    if source == ROOT / "img/crew3" or not (source / "wick.glb").is_file():
        sys.exit("Use the unmodified cast from the art pack, in a separate directory.")
    for p in sorted(source.glob("*.glb")):
        model = Rig(p)
        model.make()
        model.save(ROOT / "img/crew3" / p.name)
