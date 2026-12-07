/**
 * Live Synchronized C Code Snippets, Syntax Highlighter, and Downloadable Menu-Driven C Programs.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlightC(code) {
    const keywords = new Set([
      'struct', 'int', 'void', 'if', 'else', 'while', 'for', 'do', 'return',
      'sizeof', 'NULL', 'free', 'malloc', 'printf', 'scanf', 'switch', 'case',
      'break', 'default', 'exit', 'true', 'false', 'bool'
    ]);
    return escapeHtml(code)
      .replace(/(\/\/[^\n]*)/g, '<span class="c-cmt">$1</span>')
      .replace(/("(?:[^"\\]|\\.)*")/g, '<span class="c-str">$1</span>')
      .replace(/\b([A-Za-z_]\w*)\b/g, (m) => (keywords.has(m) ? `<span class="c-kw">${m}</span>` : m))
      .replace(/\b(\d+)\b/g, '<span class="c-num">$1</span>');
  }

  const SNIPPETS = {
    SLL: {
      insertBegin: {
        title: 'SLL: Insert at Beginning',
        time: 'O(1)',
        space: 'O(1)',
        code: `struct Node* insertBegin(struct Node *head, int val) {
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return head;
    newNode->data = val;
    newNode->next = head;
    head = newNode;
    return head;
}`
      },
      insertEnd: {
        title: 'SLL: Insert at End',
        time: 'O(n) / O(1) w/ tail',
        space: 'O(1)',
        code: `struct Node* insertEnd(struct Node *head, int val) {
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return head;
    newNode->data = val; newNode->next = NULL;
    if (head == NULL) return newNode;
    struct Node *curr = head;
    while (curr->next != NULL) {
        curr = curr->next;
    }
    curr->next = newNode;
    return head;
}`
      },
      insertPos: {
        title: 'SLL: Insert at Position (1-based)',
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* insertAtPos(struct Node *head, int val, int pos) {
    if (pos == 1) return insertBegin(head, val);
    struct Node *curr = head;
    for (int i = 1; i < pos - 1 && curr != NULL; i++) {
        curr = curr->next;
    }
    if (curr == NULL) return head;
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return head;
    newNode->data = val;
    newNode->next = curr->next;
    curr->next = newNode;
    return head;
}`
      },
      deleteBegin: {
        title: 'SLL: Delete from Beginning',
        time: 'O(1)',
        space: 'O(1)',
        code: `struct Node* deleteBegin(struct Node *head) {
    if (head == NULL) return NULL;
    struct Node *temp = head;
    head = head->next;
    free(temp);
    return head;
}`
      },
      deleteEnd: {
        title: 'SLL: Delete from End',
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* deleteEnd(struct Node *head) {
    if (head == NULL) return NULL;
    if (head->next == NULL) { free(head); return NULL; }
    struct Node *curr = head;
    while (curr->next->next != NULL) {
        curr = curr->next;
    }
    struct Node *temp = curr->next;
    curr->next = NULL;
    free(temp);
    return head;
}`
      },
      deletePos: {
        title: 'SLL: Delete at Position (1-based)',
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* deleteAtPos(struct Node *head, int pos) {
    if (head == NULL) return NULL;
    if (pos == 1) return deleteBegin(head);
    struct Node *prev = head;
    for (int i = 1; i < pos - 1 && prev->next != NULL; i++) {
        prev = prev->next;
    }
    if (prev->next == NULL) return head;
    struct Node *temp = prev->next;
    prev->next = temp->next;
    free(temp);
    return head;
}`
      },
      deleteVal: {
        title: 'SLL: Delete by Value',
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* deleteByValue(struct Node *head, int val) {
    struct Node *curr = head, *prev = NULL;
    while (curr != NULL) {
        if (curr->data == val) {
            if (prev == NULL) head = curr->next;
            else prev->next = curr->next;
            free(curr);
            return head;
        }
        prev = curr;
        curr = curr->next;
    }
    return head;
}`
      },
      search: {
        title: 'Linear Search',
        time: 'O(n)',
        space: 'O(1)',
        code: `int searchValue(struct Node *head, int target) {
    struct Node *curr = head;
    int pos = 1;
    while (curr != NULL) {
        if (curr->data == target) {
            return pos;
        }
        curr = curr->next;
        pos++;
    }
    return -1;
}`
      },
      searchPos: {
        title: 'Access by Position (1-based)',
        time: 'O(n)',
        space: 'O(1)',
        code: `int getAtPosition(struct Node *head, int pos) {
    struct Node *curr = head;
    int i = 1;
    while (curr != NULL && i < pos) {
        curr = curr->next;
        i++;
    }
    return curr ? curr->data : -1;
}`
      },
      display: {
        title: 'Forward Traversal',
        time: 'O(n)',
        space: 'O(1)',
        code: `void displayList(struct Node *head) {
    struct Node *curr = head;
    while (curr != NULL) {
        printf("%d -> ", curr->data);
        curr = curr->next;
    }
    printf("NULL\\n");
}`
      },
      reverseIter: {
        title: 'SLL: Iterative 3-Pointer Reversal',
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* reverseIterative(struct Node *head) {
    struct Node *prev = NULL, *curr = head, *next = NULL;
    while (curr != NULL) {
        next = curr->next;
        curr->next = prev;
        prev = curr;
        curr = next;
    }
    return prev;
}`
      },
      reverseRec: {
        title: 'SLL: Recursive Reversal',
        time: 'O(n)',
        space: 'O(n) call stack',
        code: `struct Node* reverseRecursive(struct Node *head) {
    if (head == NULL || head->next == NULL) return head;
    struct Node *newHead = reverseRecursive(head->next);
    head->next->next = head;
    head->next = NULL;
    return newHead;
}`
      },
      bubbleSort: {
        title: 'Bubble Sort (Data Swapping)',
        time: 'O(n^2)',
        space: 'O(1)',
        code: `void bubbleSort(struct Node *head) {
    if (!head) return;
    int swapped;
    do {
        swapped = 0;
        struct Node *curr = head;
        while (curr->next != NULL) {
            if (curr->data > curr->next->data) {
                int tmp = curr->data;
                curr->data = curr->next->data;
                curr->next->data = tmp;
                swapped = 1;
            }
            curr = curr->next;
        }
    } while (swapped);
}`
      },
      insertionSort: {
        title: 'Insertion Sort (Pointer Relinking)',
        time: 'O(n^2)',
        space: 'O(1)',
        code: `struct Node* insertionSort(struct Node *head) {
    struct Node *sorted = NULL, *curr = head;
    while (curr != NULL) {
        struct Node *next = curr->next;
        if (!sorted || sorted->data >= curr->data) {
            curr->next = sorted;
            sorted = curr;
        } else {
            struct Node *s = sorted;
            while (s->next && s->next->data < curr->data)
                s = s->next;
            curr->next = s->next;
            s->next = curr;
        }
        curr = next;
    }
    return sorted;
}`
      },
      mergeSort: {
        title: 'Merge Sort (Split & Merge)',
        time: 'O(n log n)',
        space: 'O(log n) stack',
        code: `struct Node* mergeSort(struct Node *head) {
    if (!head || !head->next) return head;
    struct Node *slow = head, *fast = head->next;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    struct Node *right = slow->next;
    slow->next = NULL;
    return sortedMerge(mergeSort(head), mergeSort(right));
}`
      },
      findMiddle: {
        title: 'Find Middle (Fast & Slow Pointers)',
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* findMiddle(struct Node *head) {
    struct Node *slow = head, *fast = head;
    while (fast != NULL && fast->next != NULL) {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;
}`
      },
      nthFromEnd: {
        title: 'Find Nth Node from End',
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* nthFromEnd(struct Node *head, int n) {
    struct Node *slow = head, *fast = head;
    for (int i = 0; i < n && fast != NULL; i++) {
        fast = fast->next;
    }
    while (fast != NULL) {
        slow = slow->next;
        fast = fast->next;
    }
    return slow;
}`
      },
      floydCycle: {
        title: "Floyd's Cycle Detection & Entry",
        time: 'O(n)',
        space: 'O(1)',
        code: `struct Node* detectCycleEntry(struct Node *head) {
    struct Node *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            slow = head;
            while (slow != fast) {
                slow = slow->next;
                fast = fast->next;
            }
            return slow;
        }
    }
    return NULL;
}`
      },
      isPalindrome: {
        title: 'Palindrome Check (Reverse & Restore)',
        time: 'O(n)',
        space: 'O(1)',
        code: `bool isPalindrome(struct Node *head) {
    if (!head || !head->next) return true;
    struct Node *slow = head, *fast = head;
    while (fast->next && fast->next->next) {
        slow = slow->next; fast = fast->next->next;
    }
    struct Node *second = reverseIterative(slow->next);
    struct Node *p1 = head, *p2 = second;
    bool ok = true;
    while (p2) {
        if (p1->data != p2->data) { ok = false; break; }
        p1 = p1->next; p2 = p2->next;
    }
    slow->next = reverseIterative(second);
    return ok;
}`
      },
      destroy: {
        title: 'Destroy Entire List',
        time: 'O(n)',
        space: 'O(1)',
        code: `void destroyList(struct Node **head) {
    struct Node *curr = *head, *next;
    while (curr != NULL) {
        next = curr->next;
        free(curr);
        curr = next;
    }
    *head = NULL;
}`
      }
    },
    DLL: {
      insertBegin: {
        title: 'DLL: Insert at Beginning',
        time: 'O(1)',
        space: 'O(1)',
        code: `void insertBegin(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return;
    newNode->data = val; newNode->prev = NULL; newNode->next = NULL;
    if (*head == NULL) {
        *head = *tail = newNode;
        return;
    }
    newNode->next = *head;
    (*head)->prev = newNode;
    *head = newNode;
}`
      },
      insertEnd: {
        title: 'DLL: Insert at End',
        time: 'O(1)',
        space: 'O(1)',
        code: `void insertEnd(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return;
    newNode->data = val; newNode->next = NULL; newNode->prev = *tail;
    if (*tail == NULL) {
        *head = *tail = newNode;
        return;
    }
    (*tail)->next = newNode;
    *tail = newNode;
}`
      },
      deleteBegin: {
        title: 'DLL: Delete from Beginning',
        time: 'O(1)',
        space: 'O(1)',
        code: `void deleteBegin(struct Node **head, struct Node **tail) {
    if (*head == NULL) return;
    struct Node *temp = *head;
    *head = (*head)->next;
    if (*head) (*head)->prev = NULL;
    else *tail = NULL;
    free(temp);
}`
      },
      deleteEnd: {
        title: 'DLL: Delete from End',
        time: 'O(1)',
        space: 'O(1)',
        code: `void deleteEnd(struct Node **head, struct Node **tail) {
    if (*tail == NULL) return;
    struct Node *temp = *tail;
    *tail = (*tail)->prev;
    if (*tail) (*tail)->next = NULL;
    else *head = NULL;
    free(temp);
}`
      },
      displayBack: {
        title: 'DLL: Backward Traversal',
        time: 'O(n)',
        space: 'O(1)',
        code: `void displayBackward(struct Node *tail) {
    struct Node *curr = tail;
    while (curr != NULL) {
        printf("%d <-> ", curr->data);
        curr = curr->prev;
    }
    printf("NULL\\n");
}`
      },
      reverseIter: {
        title: 'DLL: Reverse by Swapping prev & next',
        time: 'O(n)',
        space: 'O(1)',
        code: `void reverseDLL(struct Node **head, struct Node **tail) {
    struct Node *curr = *head, *temp = NULL;
    while (curr != NULL) {
        temp = curr->prev;
        curr->prev = curr->next;
        curr->next = temp;
        curr = curr->prev;
    }
    temp = *head; *head = *tail; *tail = temp;
}`
      }
    },
    CSLL: {
      insertBegin: {
        title: 'CSLL: Insert at Beginning',
        time: 'O(1) w/ tail',
        space: 'O(1)',
        code: `void insertBegin(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return;
    newNode->data = val;
    if (*head == NULL) {
        newNode->next = newNode;
        *head = *tail = newNode;
        return;
    }
    newNode->next = *head;
    (*tail)->next = newNode;
    *head = newNode;
}`
      },
      insertEnd: {
        title: 'CSLL: Insert at End',
        time: 'O(1) w/ tail',
        space: 'O(1)',
        code: `void insertEnd(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return;
    newNode->data = val;
    if (*head == NULL) {
        newNode->next = newNode;
        *head = *tail = newNode;
        return;
    }
    newNode->next = *head;
    (*tail)->next = newNode;
    *tail = newNode;
}`
      },
      deleteBegin: {
        title: 'CSLL: Delete from Beginning',
        time: 'O(1) w/ tail',
        space: 'O(1)',
        code: `void deleteBegin(struct Node **head, struct Node **tail) {
    if (*head == NULL) return;
    struct Node *temp = *head;
    if (*head == *tail) {
        *head = *tail = NULL;
    } else {
        *head = (*head)->next;
        (*tail)->next = *head;
    }
    free(temp);
}`
      },
      rotate: {
        title: 'CSLL: Rotate Ring by k',
        time: 'O(k)',
        space: 'O(1)',
        code: `void rotateCSLL(struct Node **head, struct Node **tail, int k) {
    if (*head == NULL) return;
    for (int i = 0; i < k; i++) {
        *tail = *head;
        *head = (*head)->next;
    }
}`
      },
      display: {
        title: 'CSLL: Circular Traversal (do-while)',
        time: 'O(n)',
        space: 'O(1)',
        code: `void displayCSLL(struct Node *head) {
    if (head == NULL) return;
    struct Node *curr = head;
    do {
        printf("%d -> ", curr->data);
        curr = curr->next;
    } while (curr != head);
    printf("(HEAD)\\n");
}`
      }
    },
    CDLL: {
      insertBegin: {
        title: 'CDLL: Insert at Beginning',
        time: 'O(1)',
        space: 'O(1)',
        code: `void insertBegin(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = (struct Node*)malloc(sizeof(struct Node));
    if (!newNode) return;
    newNode->data = val;
    if (*head == NULL) {
        newNode->next = newNode->prev = newNode;
        *head = *tail = newNode;
        return;
    }
    newNode->next = *head;
    newNode->prev = *tail;
    (*head)->prev = newNode;
    (*tail)->next = newNode;
    *head = newNode;
}`
      },
      deleteEnd: {
        title: 'CDLL: Delete from End',
        time: 'O(1)',
        space: 'O(1)',
        code: `void deleteEnd(struct Node **head, struct Node **tail) {
    if (*tail == NULL) return;
    struct Node *temp = *tail;
    if (*head == *tail) {
        *head = *tail = NULL;
    } else {
        *tail = (*tail)->prev;
        (*tail)->next = *head;
        (*head)->prev = *tail;
    }
    free(temp);
}`
      }
    }
  };

  /**
   * Complete, compilable, menu-driven C programs with malloc() failure checking.
   */
  const DOWNLOADABLE_PROGRAMS = {
    'singly_linked_list.c': `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int data;
    struct Node *next;
};

struct Node* createNode(int val) {
    struct Node *node = (struct Node*)malloc(sizeof(struct Node));
    if (!node) {
        fprintf(stderr, "Memory allocation failed!\\n");
        exit(EXIT_FAILURE);
    }
    node->data = val;
    node->next = NULL;
    return node;
}

void insertBegin(struct Node **head, int val) {
    struct Node *newNode = createNode(val);
    newNode->next = *head;
    *head = newNode;
}

void insertEnd(struct Node **head, int val) {
    struct Node *newNode = createNode(val);
    if (*head == NULL) {
        *head = newNode;
        return;
    }
    struct Node *curr = *head;
    while (curr->next != NULL) curr = curr->next;
    curr->next = newNode;
}

void deleteBegin(struct Node **head) {
    if (*head == NULL) { printf("List is empty.\\n"); return; }
    struct Node *temp = *head;
    *head = (*head)->next;
    free(temp);
}

void deleteEnd(struct Node **head) {
    if (*head == NULL) { printf("List is empty.\\n"); return; }
    if ((*head)->next == NULL) { free(*head); *head = NULL; return; }
    struct Node *curr = *head;
    while (curr->next->next != NULL) curr = curr->next;
    free(curr->next);
    curr->next = NULL;
}

int search(struct Node *head, int key) {
    int pos = 1;
    while (head != NULL) {
        if (head->data == key) return pos;
        head = head->next;
        pos++;
    }
    return -1;
}

void reverse(struct Node **head) {
    struct Node *prev = NULL, *curr = *head, *next = NULL;
    while (curr != NULL) {
        next = curr->next;
        curr->next = prev;
        prev = curr;
        curr = next;
    }
    *head = prev;
}

void display(struct Node *head) {
    printf("HEAD -> ");
    while (head != NULL) {
        printf("[%d] -> ", head->data);
        head = head->next;
    }
    printf("NULL\\n");
}

void destroyList(struct Node **head) {
    struct Node *curr = *head;
    while (curr != NULL) {
        struct Node *next = curr->next;
        free(curr);
        curr = next;
    }
    *head = NULL;
}

int main(void) {
    struct Node *head = NULL;
    int choice, val;
    while (1) {
        printf("\\n1.InsertBegin 2.InsertEnd 3.DelBegin 4.DelEnd 5.Search 6.Reverse 7.Display 0.Exit\\nChoice: ");
        if (scanf("%d", &choice) != 1 || choice == 0) break;
        switch (choice) {
            case 1: printf("Val: "); if (scanf("%d", &val) == 1) insertBegin(&head, val); break;
            case 2: printf("Val: "); if (scanf("%d", &val) == 1) insertEnd(&head, val); break;
            case 3: deleteBegin(&head); break;
            case 4: deleteEnd(&head); break;
            case 5: printf("Key: "); if (scanf("%d", &val) == 1) printf("Pos: %d\\n", search(head, val)); break;
            case 6: reverse(&head); break;
            case 7: display(head); break;
            default: printf("Invalid option.\\n");
        }
    }
    destroyList(&head);
    return 0;
}
`,

    'doubly_linked_list.c': `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int data;
    struct Node *prev;
    struct Node *next;
};

struct Node* createNode(int val) {
    struct Node *node = (struct Node*)malloc(sizeof(struct Node));
    if (!node) {
        fprintf(stderr, "Memory allocation failed!\\n");
        exit(EXIT_FAILURE);
    }
    node->data = val;
    node->prev = NULL;
    node->next = NULL;
    return node;
}

void insertBegin(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = createNode(val);
    if (*head == NULL) { *head = *tail = newNode; return; }
    newNode->next = *head;
    (*head)->prev = newNode;
    *head = newNode;
}

void insertEnd(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = createNode(val);
    if (*tail == NULL) { *head = *tail = newNode; return; }
    (*tail)->next = newNode;
    newNode->prev = *tail;
    *tail = newNode;
}

void deleteBegin(struct Node **head, struct Node **tail) {
    if (*head == NULL) return;
    struct Node *temp = *head;
    *head = (*head)->next;
    if (*head) (*head)->prev = NULL;
    else *tail = NULL;
    free(temp);
}

void deleteEnd(struct Node **head, struct Node **tail) {
    if (*tail == NULL) return;
    struct Node *temp = *tail;
    *tail = (*tail)->prev;
    if (*tail) (*tail)->next = NULL;
    else *head = NULL;
    free(temp);
}

void reverseDLL(struct Node **head, struct Node **tail) {
    struct Node *curr = *head, *temp = NULL;
    while (curr != NULL) {
        temp = curr->prev;
        curr->prev = curr->next;
        curr->next = temp;
        curr = curr->prev;
    }
    temp = *head; *head = *tail; *tail = temp;
}

void displayForward(struct Node *head) {
    printf("NULL <- ");
    while (head) { printf("[%d] <-> ", head->data); head = head->next; }
    printf("NULL\\n");
}

void displayBackward(struct Node *tail) {
    printf("TAIL -> ");
    while (tail) { printf("[%d] <-> ", tail->data); tail = tail->prev; }
    printf("NULL\\n");
}

void destroyList(struct Node **head, struct Node **tail) {
    struct Node *curr = *head;
    while (curr) { struct Node *nxt = curr->next; free(curr); curr = nxt; }
    *head = *tail = NULL;
}

int main(void) {
    struct Node *head = NULL, *tail = NULL;
    int choice, val;
    while (1) {
        printf("\\n1.InsertBegin 2.InsertEnd 3.DelBegin 4.DelEnd 5.Reverse 6.Fwd 7.Bwd 0.Exit\\nChoice: ");
        if (scanf("%d", &choice) != 1 || choice == 0) break;
        switch (choice) {
            case 1: printf("Val: "); if (scanf("%d", &val) == 1) insertBegin(&head, &tail, val); break;
            case 2: printf("Val: "); if (scanf("%d", &val) == 1) insertEnd(&head, &tail, val); break;
            case 3: deleteBegin(&head, &tail); break;
            case 4: deleteEnd(&head, &tail); break;
            case 5: reverseDLL(&head, &tail); break;
            case 6: displayForward(head); break;
            case 7: displayBackward(tail); break;
            default: printf("Invalid option.\\n");
        }
    }
    destroyList(&head, &tail);
    return 0;
}
`,

    'circular_singly_linked_list.c': `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int data;
    struct Node *next;
};

struct Node* createNode(int val) {
    struct Node *node = (struct Node*)malloc(sizeof(struct Node));
    if (!node) { fprintf(stderr, "malloc failed\\n"); exit(EXIT_FAILURE); }
    node->data = val;
    node->next = NULL;
    return node;
}

void insertBegin(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = createNode(val);
    if (*head == NULL) { newNode->next = newNode; *head = *tail = newNode; return; }
    newNode->next = *head;
    (*tail)->next = newNode;
    *head = newNode;
}

void insertEnd(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = createNode(val);
    if (*head == NULL) { newNode->next = newNode; *head = *tail = newNode; return; }
    newNode->next = *head;
    (*tail)->next = newNode;
    *tail = newNode;
}

void deleteBegin(struct Node **head, struct Node **tail) {
    if (*head == NULL) return;
    struct Node *temp = *head;
    if (*head == *tail) { *head = *tail = NULL; }
    else { *head = (*head)->next; (*tail)->next = *head; }
    free(temp);
}

void deleteEnd(struct Node **head, struct Node **tail) {
    if (*head == NULL) return;
    if (*head == *tail) { free(*head); *head = *tail = NULL; return; }
    struct Node *curr = *head;
    while (curr->next != *tail) curr = curr->next;
    curr->next = *head;
    free(*tail);
    *tail = curr;
}

void display(struct Node *head) {
    if (!head) { printf("Empty CSLL\\n"); return; }
    struct Node *curr = head;
    do {
        printf("[%d] -> ", curr->data);
        curr = curr->next;
    } while (curr != head);
    printf("(back to HEAD)\\n");
}

void destroyList(struct Node **head, struct Node **tail) {
    if (!*head) return;
    (*tail)->next = NULL;
    struct Node *curr = *head;
    while (curr) { struct Node *nxt = curr->next; free(curr); curr = nxt; }
    *head = *tail = NULL;
}

int main(void) {
    struct Node *head = NULL, *tail = NULL;
    int choice, val;
    while (1) {
        printf("\\n1.InsertBegin 2.InsertEnd 3.DelBegin 4.DelEnd 5.Display 0.Exit\\nChoice: ");
        if (scanf("%d", &choice) != 1 || choice == 0) break;
        switch (choice) {
            case 1: printf("Val: "); if (scanf("%d", &val) == 1) insertBegin(&head, &tail, val); break;
            case 2: printf("Val: "); if (scanf("%d", &val) == 1) insertEnd(&head, &tail, val); break;
            case 3: deleteBegin(&head, &tail); break;
            case 4: deleteEnd(&head, &tail); break;
            case 5: display(head); break;
            default: printf("Invalid option.\\n");
        }
    }
    destroyList(&head, &tail);
    return 0;
}
`,

    'circular_doubly_linked_list.c': `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int data;
    struct Node *prev;
    struct Node *next;
};

struct Node* createNode(int val) {
    struct Node *node = (struct Node*)malloc(sizeof(struct Node));
    if (!node) { fprintf(stderr, "malloc failed\\n"); exit(EXIT_FAILURE); }
    node->data = val;
    node->prev = node->next = NULL;
    return node;
}

void insertBegin(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = createNode(val);
    if (*head == NULL) { newNode->next = newNode->prev = newNode; *head = *tail = newNode; return; }
    newNode->next = *head;
    newNode->prev = *tail;
    (*head)->prev = newNode;
    (*tail)->next = newNode;
    *head = newNode;
}

void insertEnd(struct Node **head, struct Node **tail, int val) {
    struct Node *newNode = createNode(val);
    if (*head == NULL) { newNode->next = newNode->prev = newNode; *head = *tail = newNode; return; }
    newNode->next = *head;
    newNode->prev = *tail;
    (*tail)->next = newNode;
    (*head)->prev = newNode;
    *tail = newNode;
}

void deleteBegin(struct Node **head, struct Node **tail) {
    if (*head == NULL) return;
    struct Node *temp = *head;
    if (*head == *tail) { *head = *tail = NULL; }
    else { *head = (*head)->next; (*head)->prev = *tail; (*tail)->next = *head; }
    free(temp);
}

void deleteEnd(struct Node **head, struct Node **tail) {
    if (*tail == NULL) return;
    struct Node *temp = *tail;
    if (*head == *tail) { *head = *tail = NULL; }
    else { *tail = (*tail)->prev; (*tail)->next = *head; (*head)->prev = *tail; }
    free(temp);
}

void displayForward(struct Node *head) {
    if (!head) { printf("Empty CDLL\\n"); return; }
    struct Node *curr = head;
    do { printf("[%d] <-> ", curr->data); curr = curr->next; } while (curr != head);
    printf("(HEAD)\\n");
}

void destroyList(struct Node **head, struct Node **tail) {
    if (!*head) return;
    (*tail)->next = NULL;
    struct Node *curr = *head;
    while (curr) { struct Node *nxt = curr->next; free(curr); curr = nxt; }
    *head = *tail = NULL;
}

int main(void) {
    struct Node *head = NULL, *tail = NULL;
    int choice, val;
    while (1) {
        printf("\\n1.InsertBegin 2.InsertEnd 3.DelBegin 4.DelEnd 5.Display 0.Exit\\nChoice: ");
        if (scanf("%d", &choice) != 1 || choice == 0) break;
        switch (choice) {
            case 1: printf("Val: "); if (scanf("%d", &val) == 1) insertBegin(&head, &tail, val); break;
            case 2: printf("Val: "); if (scanf("%d", &val) == 1) insertEnd(&head, &tail, val); break;
            case 3: deleteBegin(&head, &tail); break;
            case 4: deleteEnd(&head, &tail); break;
            case 5: displayForward(head); break;
            default: printf("Invalid option.\\n");
        }
    }
    destroyList(&head, &tail);
    return 0;
}
`,

    'advanced_linked_lists.c': `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int data;
    struct Node *next;
};

struct Node* createNode(int val) {
    struct Node *n = (struct Node*)malloc(sizeof(struct Node));
    if (!n) { fprintf(stderr, "malloc failed\\n"); exit(EXIT_FAILURE); }
    n->data = val; n->next = NULL;
    return n;
}

struct Node* findMiddle(struct Node *head) {
    struct Node *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;
}

struct Node* detectCycleEntry(struct Node *head) {
    struct Node *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            slow = head;
            while (slow != fast) { slow = slow->next; fast = fast->next; }
            return slow;
        }
    }
    return NULL;
}

struct Node* sortedMerge(struct Node *a, struct Node *b) {
    struct Node dummy; dummy.next = NULL;
    struct Node *tail = &dummy;
    while (a && b) {
        if (a->data <= b->data) { tail->next = a; a = a->next; }
        else { tail->next = b; b = b->next; }
        tail = tail->next;
    }
    tail->next = a ? a : b;
    return dummy.next;
}

struct Node* mergeSort(struct Node *head) {
    if (!head || !head->next) return head;
    struct Node *slow = head, *fast = head->next;
    while (fast && fast->next) { slow = slow->next; fast = fast->next->next; }
    struct Node *right = slow->next;
    slow->next = NULL;
    return sortedMerge(mergeSort(head), mergeSort(right));
}

int main(void) {
    struct Node *head = createNode(40);
    head->next = createNode(10);
    head->next->next = createNode(30);
    head->next->next->next = createNode(20);
    head = mergeSort(head);
    struct Node *mid = findMiddle(head);
    printf("Sorted middle: %d\\n", mid ? mid->data : -1);
    while (head) { struct Node *t = head; head = head->next; free(t); }
    return 0;
}
`,

    'polynomial_linked_list.c': `#include <stdio.h>
#include <stdlib.h>

struct PolynomialNode {
    int coefficient;
    int exponent;
    struct PolynomialNode *next;
};

struct PolynomialNode* createTerm(int coeff, int exp) {
    struct PolynomialNode *node = (struct PolynomialNode*)malloc(sizeof(struct PolynomialNode));
    if (!node) { fprintf(stderr, "malloc failed\\n"); exit(EXIT_FAILURE); }
    node->coefficient = coeff;
    node->exponent = exp;
    node->next = NULL;
    return node;
}

void insertTermDesc(struct PolynomialNode **poly, int coeff, int exp) {
    if (coeff == 0) return;
    struct PolynomialNode *curr = *poly, *prev = NULL;
    while (curr && curr->exponent > exp) { prev = curr; curr = curr->next; }
    if (curr && curr->exponent == exp) {
        curr->coefficient += coeff;
        if (curr->coefficient == 0) {
            if (prev) prev->next = curr->next;
            else *poly = curr->next;
            free(curr);
        }
        return;
    }
    struct PolynomialNode *node = createTerm(coeff, exp);
    node->next = curr;
    if (prev) prev->next = node;
    else *poly = node;
}

struct PolynomialNode* addPolynomials(struct PolynomialNode *p, struct PolynomialNode *q) {
    struct PolynomialNode *res = NULL;
    while (p) { insertTermDesc(&res, p->coefficient, p->exponent); p = p->next; }
    while (q) { insertTermDesc(&res, q->coefficient, q->exponent); q = q->next; }
    return res;
}

void printPoly(struct PolynomialNode *p) {
    if (!p) { printf("0\\n"); return; }
    while (p) {
        printf("%+dx^%d ", p->coefficient, p->exponent);
        p = p->next;
    }
    printf("\\n");
}

void freePoly(struct PolynomialNode **p) {
    while (*p) { struct PolynomialNode *t = *p; *p = (*p)->next; free(t); }
}

int main(void) {
    struct PolynomialNode *P = NULL, *Q = NULL;
    insertTermDesc(&P, 5, 3); insertTermDesc(&P, 4, 2); insertTermDesc(&P, 2, 0);
    insertTermDesc(&Q, 3, 3); insertTermDesc(&Q, 2, 2); insertTermDesc(&Q, 7, 1); insertTermDesc(&Q, 1, 0);
    struct PolynomialNode *S = addPolynomials(P, Q);
    printf("P(x) = "); printPoly(P);
    printf("Q(x) = "); printPoly(Q);
    printf("P+Q  = "); printPoly(S);
    freePoly(&P); freePoly(&Q); freePoly(&S);
    return 0;
}
`
  };

  class CCodeVisualizer {
    constructor(containerEl) {
      this.container = containerEl;
    }

    getSnippet(listType, opKey) {
      const byType = SNIPPETS[listType] || {};
      return byType[opKey] || SNIPPETS.SLL[opKey] || SNIPPETS.SLL.insertBegin;
    }

    render(snapshot, fallbackType = 'SLL') {
      if (!this.container) return;
      const listType = (snapshot && snapshot.listType) || fallbackType;
      const opKey = (snapshot && snapshot.cCodeOp) || 'insertBegin';
      const activeLine = (snapshot && snapshot.cLine) || null;
      const snip = this.getSnippet(listType, opKey);
      const lines = snip.code.split('\n');
      const vars = (snapshot && snapshot.vars) || {};

      const linesHtml = lines.map((ln, idx) => {
        const lineNo = idx + 1;
        const isActive = activeLine === lineNo;
        return `<div class="llv-code-line ${isActive ? 'is-active' : ''}"><span class="llv-line-no">${lineNo}</span><span class="llv-line-src">${highlightC(ln)}</span></div>`;
      }).join('');

      const varEntries = Object.entries(vars);
      const varsHtml = varEntries.length
        ? `<div class="llv-var-tracker">${varEntries.map(([k, v]) => `<span class="llv-var-chip"><em>${escapeHtml(k)}</em> = <code>${escapeHtml(v)}</code></span>`).join('')}</div>`
        : '';

      this.container.innerHTML = `
        <div class="llv-code-header">
          <div>
            <strong>${escapeHtml(snip.title)}</strong>
            <div class="llv-code-badges">
              <span class="llv-badge-sm">Time: ${escapeHtml(snip.time)}</span>
              <span class="llv-badge-sm">Aux Space: ${escapeHtml(snip.space)}</span>
            </div>
          </div>
          <div class="llv-code-actions">
            <button type="button" class="llv-btn llv-btn-xs" data-ccode-copy="${escapeHtml(listType)}:${escapeHtml(opKey)}">Copy</button>
          </div>
        </div>
        ${snapshot && snapshot.pseudocode ? `<div class="llv-pseudo-bar"><strong>Pseudocode:</strong> <code>${escapeHtml(snapshot.pseudocode)}</code></div>` : ''}
        <div class="llv-code-body" role="region" aria-label="Synchronized C Code">${linesHtml}</div>
        ${varsHtml}
      `;

      const copyBtn = this.container.querySelector('[data-ccode-copy]');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(snip.code);
            copyBtn.textContent = 'Copied!';
            setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1200);
          }
        });
      }
    }
  }

  function downloadCProgram(filename) {
    const src = DOWNLOADABLE_PROGRAMS[filename];
    if (!src) return false;
    if (typeof Blob !== 'undefined' && typeof document !== 'undefined') {
      const blob = new Blob([src], { type: 'text/x-c;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return true;
  }

  LLV.CCode = {
    SNIPPETS,
    DOWNLOADABLE_PROGRAMS,
    CCodeVisualizer,
    highlightC,
    downloadCProgram
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LLV.CCode;
  }
})(typeof window !== 'undefined' ? window : globalThis);
