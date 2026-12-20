export interface ChatMessage {
    id: string;
    roomId: string;
    playerId: string;
    username: string;
    text: string;
    timestamp: number;
}
export interface JoinRoomResponse {
    success: boolean;
    error?: string;
}



