import { useState } from "react";

export type TFocusHandle = { focused: boolean; onFocus: () => void; onBlur: () => void };

export const useFocus = (): TFocusHandle => {
	const [focused, setFocused] = useState(false);
	return { focused, onFocus: (): void => setFocused(true), onBlur: (): void => setFocused(false) };
};
