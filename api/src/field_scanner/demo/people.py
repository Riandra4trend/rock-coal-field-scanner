"""Fictional sites, pit blocks and samplers for the demo. No real company, concession or person."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class DemoSite:
    site_id: str
    prefix: str
    latitude: float
    longitude: float
    blocks: tuple[str, ...]


COAL_SITE = DemoSite(
    "demo-coal-pit", "CP", -0.9512, 116.7034, ("PB-01", "PB-02", "PB-03", "PB-04", "PB-05", "PB-06")
)
MINERAL_SITE = DemoSite("demo-prospect", "PS", -3.9821, 122.0517, ("TR-07", "TR-08", "TR-11"))
SAMPLERS = ("Rina Kartika", "Agus Prasetyo", "Yohanes Sitorus", "Made Wirawan", "Nur Aini")
LAB_NAME = "Lab Uji Demo Samarinda"
