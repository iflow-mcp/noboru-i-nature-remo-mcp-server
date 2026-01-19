import { getUserAgent } from "universal-user-agent";
import { VERSION } from "./version.js";
import { createNatureRemoError } from "./errors.js";

type RequestOptions = {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
}

async function parseResponseBody(response: Response): Promise<unknown> {
    const contentType = response.headers.get("content-type");
    if (contentType?.includes("application/json")) {
        return response.json();
    }
    return response.text();
}

export function buildUrl(baseUrl: string, params: Record<string, string | number | undefined>): string {
    const url = new URL(baseUrl);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
            url.searchParams.append(key, value.toString());
        }
    });
    return url.toString();
}

const USER_AGENT = `noboru-i/nature-remo-mcp-server/v${VERSION} ${getUserAgent()}`;

// 模拟数据，用于本地测试
const MOCK_DATA: Record<string, unknown> = {
    "https://api.nature.global/1/devices": [
        {
            "id": "mock-device-1",
            "name": "Mock Device",
            "type": "REMO",
            "firmware_version": "1.0.0",
            "temperature_offset": 0,
            "humidity_offset": 0,
            "created_at": "2024-01-01T00:00:00Z"
        }
    ],
    "https://api.nature.global/1/appliances": [
        {
            "id": "mock-appliance-1",
            "name": "Mock TV",
            "type": "TV",
            "model": "Mock TV Model",
            "manufacturer": "Mock Manufacturer",
            "remote_name": "Mock Remote",
            "image": "ico_tv"
        },
        {
            "id": "mock-appliance-2",
            "name": "Mock Aircon",
            "type": "AC",
            "model": "Mock AC Model",
            "manufacturer": "Mock Manufacturer",
            "remote_name": "Mock Remote",
            "image": "ico_ac"
        }
    ]
};

export async function natureRemoRequest(
    url: string,
    options: RequestOptions = {}
): Promise<unknown> {
    const headers: Record<string, string> = {
        "Accept": "application/json",
        "User-Agent": USER_AGENT,
        ...options.headers,
    };

    let body: FormData | undefined;

    if (options.method === "POST" && options.body) {
        if (options.body instanceof FormData) {
            body = options.body;
        }
    }

    // 如果没有ACCESS_TOKEN，返回模拟数据
    if (!process.env.ACCESS_TOKEN) {
        console.error(`[MOCK MODE] Using mock data for ${url}`);
        if (options.method === "POST") {
            return { success: true, message: "Mock operation successful" };
        }
        return MOCK_DATA[url] || [];
    }

    if (process.env.ACCESS_TOKEN) {
        headers["Authorization"] = `Bearer ${process.env.ACCESS_TOKEN}`;
    }

    console.error(`Requesting ${url} with body: ${JSON.stringify(Object.fromEntries(body?.entries() || []))}`);
    const response = await fetch(url, {
        method: options.method || "GET",
        headers,
        body: body,
    });

    const responseBody = await parseResponseBody(response);
    console.error(`Response: ${response.status} ${responseBody}`);

    if (!response.ok) {
        throw createNatureRemoError(response.status, responseBody);
    }

    return responseBody;
}