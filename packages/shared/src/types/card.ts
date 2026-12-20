export interface Card {
    id: string;
    name: string;
    effect: "add" | "multiply" | "reveal";
    amount: number;
}