export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    profile_photo_url?: string;
    created_at: string;
    updated_at: string;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface PaginatedUsers {
    data: User[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}

export interface BrowserSession {
    agent: { browser: string; platform: string; is_desktop: boolean };
    ip_address: string;
    is_current_device: boolean;
    last_active: string;
}

// @lgs-if two-factor
export interface TwoFactorState {
    enabled: boolean;
    pending: boolean;
    setup: { qrCode: string; secret: string } | null;
}
// @lgs-end

// @lgs-if api-tokens
export interface ApiToken {
    id: number;
    name: string;
    abilities: string[] | null;
    last_used_at: string | null;
    created_at: string;
}
// @lgs-end
