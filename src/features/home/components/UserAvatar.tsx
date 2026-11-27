import React, { useState } from "react";
import Image from "next/image";
import { cn } from "@/shared/utils/utils";
import type { HomeUserRef } from "../types";

export const UserAvatar = ({
    user,
    baseUrl,
    size = 16,
    className,
}: {
    user: HomeUserRef | null | undefined;
    baseUrl: string;
    size?: number;
    className?: string;
}) => {
    const [failed, setFailed] = useState(false);
    const url = user?.picture?.url;
    const style = { width: size, height: size };

    if (url && !failed) {
        return (
            <Image
                src={url.startsWith("http") ? url : `${baseUrl}${url}`}
                alt=""
                width={size}
                height={size}
                style={style}
                onError={() => setFailed(true)}
                className={cn("shrink-0 rounded-full object-cover border border-white/10", className)}
            />
        );
    }
    return (
        <span
            style={{ ...style, fontSize: Math.max(8, size * 0.45) }}
            className={cn("shrink-0 inline-flex items-center justify-center rounded-full bg-slate-700 font-bold text-slate-200", className)}
        >
            {user?.username?.charAt(0).toUpperCase() || "?"}
        </span>
    );
};
