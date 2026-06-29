import psutil
import time
from dataclasses import dataclass
from typing import Optional


@dataclass
class ResourceMetrics:
    cpu_percent: float
    memory_mb: float
    duration_seconds: float


class MetricsCollector:
    def __init__(self):
        self._start_time: Optional[float] = None
        self._start_cpu: Optional[float] = None

    def start_tracking(self):
        self._start_time = time.time()
        self._start_cpu = psutil.cpu_percent(interval=None)

    def stop_tracking(self) -> ResourceMetrics:
        if self._start_time is None:
            return ResourceMetrics(cpu_percent=0, memory_mb=0, duration_seconds=0)

        duration = time.time() - self._start_time
        cpu_percent = psutil.cpu_percent(interval=None)
        memory = psutil.virtual_memory()
        memory_mb = memory.used / (1024 * 1024)

        self._start_time = None
        self._start_cpu = None

        return ResourceMetrics(
            cpu_percent=cpu_percent,
            memory_mb=round(memory_mb, 2),
            duration_seconds=round(duration, 2),
        )


def get_current_metrics() -> dict:
    cpu_percent = psutil.cpu_percent(interval=0.1)
    memory = psutil.virtual_memory()
    memory_mb = memory.used / (1024 * 1024)

    return {"cpu_usage_percent": cpu_percent, "memory_usage_mb": round(memory_mb, 2)}


def get_system_info() -> dict:
    cpu_count = psutil.cpu_count()
    memory = psutil.virtual_memory()
    total_memory_gb = memory.total / (1024 * 1024 * 1024)

    return {
        "cpu_count": cpu_count,
        "total_memory_gb": round(total_memory_gb, 2),
        "cpu_percent": psutil.cpu_percent(interval=0.1),
        "memory_percent": memory.percent,
    }
