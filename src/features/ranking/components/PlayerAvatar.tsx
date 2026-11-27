import Image from "next/image";
import { cn } from "@/shared/utils/utils";
import { ApiPicture } from "@/features/ranking/types";
import { avatarColor, avatarInitial, pictureUrl } from "@/features/ranking/leaderboard";

interface Props {
    userId: number;
    username: string;
    picture?: ApiPicture | null;
    size: number;
    className?: string;
}

export function PlayerAvatar({ userId, username, picture, size, className }: Props) {
    const src = pictureUrl(picture);
    return (
        <div
            className={cn(
                "rounded-xl border border-white/10 flex items-center justify-center font-bold text-white overflow-hidden shrink-0",
                src ? "bg-slate-800" : avatarColor(userId),
                className
            )}
            style={{ width: size, height: size }}
        >
            {src
                ? <Image src={src} alt={username} width={size * 2} height={size * 2} className="w-full h-full object-cover" />
                : <span style={{ fontSize: size * 0.42 }} className="leading-none">{avatarInitial(username)}</span>}
        </div>
    );
}
