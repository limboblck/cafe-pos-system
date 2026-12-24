from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from ..realtime.ws_manager import barista_ws_manager

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/barista")
async def barista_queue_ws(websocket: WebSocket):
    await barista_ws_manager.connect(websocket)
    try:
        await websocket.send_json({"event": "connected", "channel": "barista"})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"event": "pong"})
    except WebSocketDisconnect:
        barista_ws_manager.disconnect(websocket)
