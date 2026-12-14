import asyncio

from httpx import ASGITransport, AsyncClient

from app.main import app


def test_health() -> None:
    async def request_health() -> None:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/v1/health")
            assert response.status_code == 200
            assert response.json() == {"status": "ok"}

    asyncio.run(request_health())
