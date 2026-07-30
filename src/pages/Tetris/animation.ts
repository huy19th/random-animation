import {Color} from '../../common/constants';
import {Columns, Rows} from './settings';

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

// Each cell is a [col, row] offset within the piece's bounding box.
type Cell = [number, number];

const Shapes: Record<PieceType, Cell[][]> = {
	I: [
		[
			[0, 0],
			[1, 0],
			[2, 0],
			[3, 0],
		],
		[
			[0, 0],
			[0, 1],
			[0, 2],
			[0, 3],
		],
	],
	O: [
		[
			[0, 0],
			[1, 0],
			[0, 1],
			[1, 1],
		],
	],
	T: [
		[
			[0, 0],
			[1, 0],
			[2, 0],
			[1, 1],
		],
		[
			[1, 0],
			[0, 1],
			[1, 1],
			[1, 2],
		],
		[
			[1, 0],
			[0, 1],
			[1, 1],
			[2, 1],
		],
		[
			[0, 0],
			[0, 1],
			[1, 1],
			[0, 2],
		],
	],
	S: [
		[
			[1, 0],
			[2, 0],
			[0, 1],
			[1, 1],
		],
		[
			[0, 0],
			[0, 1],
			[1, 1],
			[1, 2],
		],
	],
	Z: [
		[
			[0, 0],
			[1, 0],
			[1, 1],
			[2, 1],
		],
		[
			[1, 0],
			[0, 1],
			[1, 1],
			[0, 2],
		],
	],
	J: [
		[
			[0, 0],
			[0, 1],
			[1, 1],
			[2, 1],
		],
		[
			[0, 0],
			[1, 0],
			[0, 1],
			[0, 2],
		],
		[
			[0, 1],
			[1, 1],
			[2, 1],
			[2, 2],
		],
		[
			[1, 0],
			[1, 1],
			[0, 2],
			[1, 2],
		],
	],
	L: [
		[
			[2, 0],
			[0, 1],
			[1, 1],
			[2, 1],
		],
		[
			[0, 0],
			[0, 1],
			[0, 2],
			[1, 2],
		],
		[
			[0, 1],
			[1, 1],
			[2, 1],
			[0, 2],
		],
		[
			[0, 0],
			[1, 0],
			[1, 1],
			[1, 2],
		],
	],
};

const PieceColor: Record<PieceType, string> = {
	I: Color.Cyan[400],
	O: Color.Yellow[400],
	T: Color.Fuchsia[500],
	S: Color.Emerald[500],
	Z: Color.Red[500],
	J: Color.Blue[500],
	L: Color.Orange[500],
};

// A fixed, loopable order the pieces spawn in - not shuffled, so the same
// sequence repeats forever, and the long bar (I) is always guaranteed to
// come back around to clear whatever has been stacked up in the well.
const PieceSequence: PieceType[] = ['T', 'J', 'O', 'I', 'S', 'Z', 'L'];

const WellColumn = Columns - 1;
const LinesPerLevel = 10;
const LineScore = [0, 40, 100, 300, 1200];

const boundingBox = (shape: Cell[]) => {
	const width = Math.max(...shape.map(([c]) => c)) + 1;
	const height = Math.max(...shape.map(([, r]) => r)) + 1;
	return {width, height};
};

const fits = (
	grid: (string | null)[][],
	shape: Cell[],
	colOffset: number,
	rowOffset: number,
) =>
	shape.every(([c, r]) => {
		const col = colOffset + c;
		const row = rowOffset + r;
		if (col < 0 || col >= Columns || row >= Rows) return false;
		return row < 0 || !grid[row][col];
	});

const hardDropRow = (grid: (string | null)[][], shape: Cell[], colOffset: number) => {
	const {height} = boundingBox(shape);
	let landing = -1;
	for (let row = 0; row <= Rows - height; row++) {
		if (fits(grid, shape, colOffset, row)) landing = row;
		else break;
	}
	return landing;
};

const columnHeights = (grid: (string | null)[][]) =>
	new Array(Columns).fill(0).map((_, col) => {
		const filledRow = grid.findIndex(row => row[col]);
		return filledRow === -1 ? 0 : Rows - filledRow;
	});

const countHoles = (grid: (string | null)[][]) => {
	let holes = 0;
	for (let col = 0; col < Columns; col++) {
		let seenBlock = false;
		for (let row = 0; row < Rows; row++) {
			if (grid[row][col]) seenBlock = true;
			else if (seenBlock) holes++;
		}
	}
	return holes;
};

// Places a piece on a scratch copy of the grid and scores the outcome so the
// "player" can pick a landing spot - this is what keeps every column but the
// well filled in, and lets pieces settle in a rotation other than spawn.
const scorePlacement = (grid: (string | null)[][], shape: Cell[], colOffset: number) => {
	const row = hardDropRow(grid, shape, colOffset);
	if (row === -1) return null;

	const scratch = grid.map(line => [...line]);
	for (const [c, r] of shape) scratch[row + r][colOffset + c] = 'x';

	const heights = columnHeights(scratch);
	const aggregateHeight = heights.reduce((a, b) => a + b, 0);
	// Squaring the gap between neighbouring columns punishes leaving any one
	// column far behind the rest much harder than a few small bumps, which
	// keeps the whole width in play instead of only ever stacking one side.
	const bumpiness = heights
		.slice(0, WellColumn)
		.reduce((sum, h, i, arr) => (i === 0 ? 0 : sum + (h - arr[i - 1]) ** 2), 0);
	const holes = countHoles(scratch);

	return {row, score: aggregateHeight + holes * 8 + bumpiness};
};

export type FallingPiece = {
	type: PieceType;
	color: string;
	shape: Cell[];
	col: number;
	row: number;
	landingRow: number;
};

export class TetrisGame {
	grid: (string | null)[][] = new Array(Rows)
		.fill(null)
		.map(() => new Array(Columns).fill(null));
	current: FallingPiece | null = null;
	clearingRows: number[] = [];
	clearTimer = 0;
	dropAccumulator = 0;
	sequenceIndex = 0;
	score = 0;
	lines = 0;
	level = 1;
	private linesSinceLevelUp = 0;

	constructor(
		public maxLevel: number,
		public speedPercent: number,
	) {
		this.spawnNext();
	}

	get dropInterval() {
		const base = Math.max(1000 - (this.level - 1) * 50, 100);
		return base / (this.speedPercent / 100);
	}

	private nextPieceType() {
		const type = PieceSequence[this.sequenceIndex % PieceSequence.length];
		this.sequenceIndex++;
		return type;
	}

	private place(type: PieceType) {
		if (type === 'I') {
			const shape = Shapes.I[1]; // always vertical, straight into the well
			const row = hardDropRow(this.grid, shape, WellColumn);
			return {shape, col: WellColumn, row};
		}

		let best: {rotation: Cell[]; col: number; row: number; score: number} | null = null;
		for (const rotation of Shapes[type]) {
			const {width} = boundingBox(rotation);
			for (let col = 0; col <= WellColumn - width; col++) {
				const placement = scorePlacement(this.grid, rotation, col);
				if (!placement) continue;
				if (!best || placement.score < best.score) {
					best = {rotation, col, row: placement.row, score: placement.score};
				}
			}
		}

		if (!best) return null;
		return {shape: best.rotation, col: best.col, row: best.row};
	}

	private spawnNext() {
		const type = this.nextPieceType();
		const placement = this.place(type);

		if (!placement || placement.row === -1) {
			this.reset();
			return;
		}

		this.current = {
			type,
			color: PieceColor[type],
			shape: placement.shape,
			col: placement.col,
			row: 0,
			landingRow: placement.row,
		};
	}

	private reset() {
		this.grid = new Array(Rows).fill(null).map(() => new Array(Columns).fill(null));
		this.score = 0;
		this.lines = 0;
		this.level = 1;
		this.linesSinceLevelUp = 0;
		this.current = null;
		this.spawnNext();
	}

	private lockCurrent() {
		const piece = this.current;
		if (!piece) return;
		for (const [c, r] of piece.shape) {
			this.grid[piece.landingRow + r][piece.col + c] = piece.color;
		}

		const fullRows: number[] = [];
		this.grid.forEach((row, index) => {
			if (row.every(cell => cell)) fullRows.push(index);
		});

		this.current = null;

		if (fullRows.length === 0) {
			this.spawnNext();
			return;
		}

		this.clearingRows = fullRows;
		this.clearTimer = 300;
		this.score += LineScore[fullRows.length] * this.level;
		this.lines += fullRows.length;
		this.linesSinceLevelUp += fullRows.length;

		while (this.linesSinceLevelUp >= LinesPerLevel) {
			this.linesSinceLevelUp -= LinesPerLevel;
			this.level++;
			if (this.level > this.maxLevel) this.level = 1;
		}
	}

	private finishClear() {
		this.grid = this.grid.filter((_, index) => !this.clearingRows.includes(index));
		while (this.grid.length < Rows) this.grid.unshift(new Array(Columns).fill(null));
		this.clearingRows = [];
		this.spawnNext();
	}

	tick(delta: number, maxLevel: number, speedPercent: number) {
		this.maxLevel = maxLevel;
		this.speedPercent = speedPercent;

		if (this.clearingRows.length > 0) {
			this.clearTimer -= delta;
			if (this.clearTimer <= 0) this.finishClear();
			return;
		}

		if (!this.current) return;

		this.dropAccumulator += delta;
		const interval = this.dropInterval;
		while (this.dropAccumulator >= interval) {
			this.dropAccumulator -= interval;
			if (this.current.row < this.current.landingRow) this.current.row++;
			else {
				this.lockCurrent();
				break;
			}
		}
	}

	get fallProgress() {
		return Math.min(this.dropAccumulator / this.dropInterval, 1);
	}
}
