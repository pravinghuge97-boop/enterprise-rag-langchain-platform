import asyncio
from datetime import datetime
from typing import Optional

from services.slack_sync_service import sync_all_workspaces
from services.job_manager import set_main_loop

_scheduler_task = None
_scheduler_interval_seconds = 300  # default 5 minutes


def start_scheduler(loop: Optional[asyncio.AbstractEventLoop] = None, interval_seconds: int = 300):
    """Start periodic scheduler to sync Slack workspaces every `interval_seconds` seconds."""
    global _scheduler_task, _scheduler_interval_seconds
    _scheduler_interval_seconds = interval_seconds
    loop = loop or asyncio.get_event_loop()
    set_main_loop(loop)

    async def _runner():
        while True:
            try:
                print(f"[Scheduler] Running periodic Slack sync at {datetime.now().isoformat()}")
                await sync_all_workspaces(periodic=True)
            except Exception as e:
                print(f"[Scheduler] Error during periodic sync: {e}")
            await asyncio.sleep(_scheduler_interval_seconds)

    if _scheduler_task is None or _scheduler_task.done():
        _scheduler_task = loop.create_task(_runner())
        print(f"[Scheduler] Started with interval {interval_seconds}s")
    return _scheduler_task


def stop_scheduler():
    global _scheduler_task
    if _scheduler_task and not _scheduler_task.done():
        _scheduler_task.cancel()
        _scheduler_task = None
        print("[Scheduler] Stopped")
*** End Patch