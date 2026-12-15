"""Backend MCP Client interface for Streamable HTTP and stdio servers."""


class McpClientManager:
    async def list_tools(self, server_url: str) -> list[str]:
        _ = server_url
        return []
