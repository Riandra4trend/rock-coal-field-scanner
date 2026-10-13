export type TListener = () => void;

export type TStore<T> = {
	get: () => T;
	set: (update: (state: T) => T) => void;
	subscribe: (listener: TListener) => () => void;
};

export const createStore = <T>(initial: T): TStore<T> => {
	let state = initial;
	const listeners = new Set<TListener>();
	return {
		get: (): T => state,
		set: (update: (state: T) => T): void => {
			state = update(state);
			for (const listener of listeners) {
				listener();
			}
		},
		subscribe: (listener: TListener): (() => void) => {
			listeners.add(listener);
			return (): void => {
				listeners.delete(listener);
			};
		},
	};
};
