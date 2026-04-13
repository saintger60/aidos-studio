---
id: algorithms-data-structures
title: Algorithms & Data Structures
triggers: [algorithms, data structures, big o, complexity, sorting, hash map, tree, graph, binary search]
domains: [engineering]
taskTypes: [refactor, performance-tuning]
weight: 6
---

# Algorithms & Data Structures — Big-O + Selection Guide

## Big-O Cheat Sheet

| Notation     | Name        | Örnek                              | n=1000 ops    |
|-------------|-------------|-------------------------------------|---------------|
| O(1)        | Constant    | Hash lookup, array index read       | 1             |
| O(log n)    | Logarithmic | Binary search, balanced BST         | ~10           |
| O(n)        | Linear      | Array scan, single loop             | 1,000         |
| O(n log n)  | Linearithmic| Merge sort, Timsort, heap sort      | ~10,000       |
| O(n²)       | Quadratic   | Bubble sort, nested loops           | 1,000,000     |
| O(2^n)      | Exponential | Recursive subset enumeration        | > 10^300      |
| O(n!)       | Factorial   | Permutation generation              | astronomical  |

### O(n²) Ne Zaman Kabul Edilebilir?

```typescript
// n < 100 ise O(n²) genellikle sorunsuz (~10K ops)
// n < 1000 ise dikkat et (~1M ops — profil yap)
// n > 10000 ise O(n²) kesinlikle sorunlu

// Küçük array sıralaması — OK
function insertionSort(arr: number[]): number[] {
  // O(n²) ama küçük n'de cache-friendly olduğu için hızlı
  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      j--;
    }
    arr[j + 1] = key;
  }
  return arr;
}
```

---

## Data Structure Selection

### Array — Sıralı, İndeksli Erişim

```typescript
// Read O(1), Search O(n), Insert/Delete O(n)
// Ne zaman kullan: ordered data, index ile erişim, iteration

// DOGRU kullanım — ordered list, sıra önemli
const recentActions: Action[] = [];
recentActions.push(newAction);      // O(1) append
const first = recentActions[0];     // O(1) index read

// YANLIS kullanım — membership check için array
const activeIds: string[] = [];
if (activeIds.includes(userId)) {   // O(n) — Set kullan
  ...
}
```

### Map/Object — Key-Value, O(1) Lookup

```typescript
// Ne zaman kullan: key'e göre hızlı erişim gerektiğinde

// YANLIS — array'de object arama (O(n))
const users: User[] = [...];
const user = users.find(u => u.id === targetId); // O(n)

// DOGRU — Map ile O(1) lookup
const userMap = new Map<string, User>(users.map(u => [u.id, u]));
const user = userMap.get(targetId); // O(1)

// Map vs Object farkı:
// Map: any key type, insertion order preserved, size property
// Object: string/symbol keys only, prototype inheritance riski
```

### Set — Unique Values, O(1) Membership

```typescript
// Ne zaman kullan: unique değerler, membership check

// YANLIS — array.includes() ile deduplication (O(n²))
function dedup(items: string[]): string[] {
  return items.filter((item, idx) => items.indexOf(item) === idx); // O(n²)
}

// DOGRU — Set ile O(n)
function dedup(items: string[]): string[] {
  return [...new Set(items)]; // O(n)
}

// Membership check
const processedIds = new Set<string>();
if (processedIds.has(id)) { // O(1)
  return; // skip
}
processedIds.add(id);
```

### Stack — LIFO Pattern

```typescript
// Ne zaman kullan: undo/redo, call stack, bracket matching, DFS

class Stack<T> {
  private items: T[] = [];
  push(item: T): void { this.items.push(item); }     // O(1)
  pop(): T | undefined { return this.items.pop(); }   // O(1)
  peek(): T | undefined { return this.items[this.items.length - 1]; } // O(1)
  isEmpty(): boolean { return this.items.length === 0; }
}

// Undo stack örneği
const undoStack = new Stack<Command>();
undoStack.push(new MoveCommand(dx, dy));
if (undoStack.peek()) undoStack.pop()?.undo();
```

### Queue — FIFO Pattern

```typescript
// Ne zaman kullan: task queue, BFS, rate limiting, buffer

// YANLIS — array.shift() ile queue (O(n))
const queue: Task[] = [];
queue.push(newTask);
const next = queue.shift(); // O(n) — tüm elemanlar kaydırılır

// DOGRU — circular buffer veya linked list tabanlı deque
// Basit uygulama için: head pointer ile O(1) dequeue
class Queue<T> {
  private items: T[] = [];
  private head = 0;
  enqueue(item: T): void { this.items.push(item); }  // O(1)
  dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    return this.items[this.head++]; // O(1) — pointer kaydır
  }
}
```

### Tree — Hierarchical, Sorted Access

```typescript
// Ne zaman kullan: hierarchical data (folder structure, DOM, org chart)
// BST: sorted access O(log n)
// B-tree: database indexes
// Segment tree: range queries

// Folder tree örneği
interface TreeNode {
  id: string;
  children: TreeNode[];
  data: FolderData;
}

function findNode(root: TreeNode, id: string): TreeNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}
```

### Trie — Prefix Search

```typescript
// Ne zaman kullan: autocomplete, spell check, IP routing

class TrieNode {
  children = new Map<string, TrieNode>();
  isEndOfWord = false;
}

class Trie {
  root = new TrieNode();

  insert(word: string): void {
    let node = this.root;
    for (const char of word) {
      if (!node.children.has(char)) {
        node.children.set(char, new TrieNode());
      }
      node = node.children.get(char)!;
    }
    node.isEndOfWord = true;
  }

  startsWith(prefix: string): boolean {
    let node = this.root;
    for (const char of prefix) {
      if (!node.children.has(char)) return false;
      node = node.children.get(char)!;
    }
    return true;
  }
}
```

---

## Sorting Selection

```typescript
// Timsort (JavaScript Array.sort default — stable, O(n log n))
// Mergesort: stable, O(n log n) garantili, extra space gerekir
// Quicksort: O(n log n) average, O(n²) worst case, in-place
// Heapsort: O(n log n) worst case, in-place, unstable

// STABLE sort ne zaman önemli?
// Aynı key'e sahip elemanların orijinal sırasını korumak gerektiğinde

// Örnek: önce name'e göre sırala, sonra department'a göre
// stable sort ile name sıralaması korunur
const sorted = employees
  .sort((a, b) => a.name.localeCompare(b.name))     // stable
  .sort((a, b) => a.department.localeCompare(b.department)); // stable
```

---

## Hash Collision — Ne Zaman Önemli?

```typescript
// Hash collision: farklı key'ler aynı bucket'a düşer
// Chaining veya open addressing ile çözülür
// Load factor > 0.75 olduğunda rehashing tetiklenir

// Pratikte ne zaman önemli:
// 1. Adversarial input (hash flooding attack) — kriptografik hash kullan
// 2. Çok sayıda collision olduğunda O(1) → O(n) degrade eder
// 3. Custom hash function yazıyorsan

// JavaScript Map/Set V8'in güvenli hash'ini kullanır — endişelenme
// Ama dışarıdan gelen key'leri hash olarak kullanıyorsan dikkat
```

---

## Common Pitfalls

```typescript
// PITFALL 1: Büyük array'de nested loops
// YANLIS — O(n²)
function findCommon(a: string[], b: string[]): string[] {
  return a.filter(item => b.includes(item)); // O(n²)
}

// DOGRU — Set ile O(n)
function findCommon(a: string[], b: string[]): string[] {
  const setB = new Set(b);
  return a.filter(item => setB.has(item)); // O(n)
}

// PITFALL 2: Loop içinde DOM query veya heavy computation
// YANLIS
items.forEach(item => {
  const container = document.querySelector("#container"); // her iterasyonda query
  container?.appendChild(render(item));
});

// DOGRU
const container = document.querySelector("#container"); // bir kere query
items.forEach(item => container?.appendChild(render(item)));

// PITFALL 3: Array.concat yerine spread (büyük array'lerde)
// YANLIS — her concat yeni array yaratır
let result: number[] = [];
chunks.forEach(chunk => { result = result.concat(chunk); }); // O(n²) total

// DOGRU
const result = chunks.flat(); // O(n)
// veya
const result = ([] as number[]).concat(...chunks); // O(n)
```

---

## Claude Kurallari

1. **`array.includes()` veya `array.find()` loop içinde kullanılamaz.** n > 100 ise `Set` veya `Map`'e dönüştür, ardından O(1) lookup yap.

2. **Nested loop yazmadan önce n analizi yap.** n > 1000 olabilecek veriye O(n²) algoritma uygulanamaz. Comment'e Big-O yaz: `// O(n log n)`.

3. **Sorting'de stability gereksinimine bak.** Çok kriterli sıralamada stable sort (Timsort/JS default) kullan, custom comparator'da sort stability'yi koru.

4. **Data structure seçimini justify et.** Membership check → `Set`, key lookup → `Map`, ordered iteration → `Array`. Yorumla belirt.

5. **Trie yerine `.startsWith()` filter kullanma.** Autocomplete için n > 10K prefix sorgusu varsa Trie yaz, array scan etme.

6. **`array.shift()` kuyruğu olarak kullanma.** Queue için head-pointer pattern veya `@datastructures-js/queue` kullan — `shift()` O(n)'dir.
