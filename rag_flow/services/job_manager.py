import asyncio
import typing

_job_subscriptions = {}
_job_event_history = {}
_main_loop = None

def set_main_loop(loop):
    global _main_loop
    _main_loop = loop

class JobManager:
    @staticmethod
    def start_pipeline(job_id: str, data: dict, background_tasks):
        from services.pipeline_service import run_pipeline_task
        if job_id not in _job_subscriptions:
            _job_subscriptions[job_id] = []
        if job_id not in _job_event_history:
            _job_event_history[job_id] = []
        background_tasks.add_task(run_pipeline_task, job_id, data)

    @staticmethod
    def start_task(job_id: str, coro_func, *args, **kwargs):
        """Start an arbitrary coroutine as a background job and track progress via job_id."""
        import asyncio

        async def _runner():
            try:
                await coro_func(*args, **kwargs)
            except Exception as e:
                print(f"[JobManager] Job {job_id} failed: {e}")

        if job_id not in _job_subscriptions:
            _job_subscriptions[job_id] = []
        if job_id not in _job_event_history:
            _job_event_history[job_id] = []
        loop = _main_loop or asyncio.get_event_loop()
        loop.create_task(_runner())

    @staticmethod
    def publish_progress(job_id: str, event_type: str, data: typing.Any):
        global _main_loop
        message = {"event": event_type, "data": data}
        
        # Store in event history for replay
        if job_id not in _job_event_history:
            _job_event_history[job_id] = []
        _job_event_history[job_id].append(message)

        if job_id in _job_subscriptions:
            for q in _job_subscriptions[job_id]:
                if _main_loop:
                    _main_loop.call_soon_threadsafe(q.put_nowait, message)
                else:
                    try:
                        q.put_nowait(message)
                    except Exception:
                        pass

    @staticmethod
    def subscribe(job_id: str) -> asyncio.Queue:
        if job_id not in _job_subscriptions:
            _job_subscriptions[job_id] = []
        q = asyncio.Queue()
        
        # Replay any already published events so client never misses progress or complete!
        if job_id in _job_event_history:
            for past_event in _job_event_history[job_id]:
                q.put_nowait(past_event)
                
        _job_subscriptions[job_id].append(q)
        return q

    @staticmethod
    def unsubscribe(job_id: str, q: asyncio.Queue):
        if job_id in _job_subscriptions and q in _job_subscriptions[job_id]:
            _job_subscriptions[job_id].remove(q)
            if len(_job_subscriptions[job_id]) == 0:
                del _job_subscriptions[job_id]
                # Cleanup history after subscriber disconnects if job completed
                if job_id in _job_event_history:
                    last_event = _job_event_history[job_id][-1]["event"] if _job_event_history[job_id] else ""
                    if last_event in ["complete", "error"]:
                        del _job_event_history[job_id]
