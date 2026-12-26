export const stdCode = `
% between(+Low, +High, ?Value)
% True if Low =< Value =< High (assuming integers)
between(Low, High, Low) :- Low =< High.
between(Low, High, Value) :-
    Low < High,
    NextLow is Low + 1,
    between(NextLow, High, Value).

% union(+List1, +List2, -Union)
% Union of two lists without duplicates (order not preserved)
union([], L, L).
union([H|T], L2, Union) :-
    (   member(H, L2)
    ->  union(T, L2, Union)
    ;   Union = [H|Rest],
        union(T, L2, Rest)
    ).

% intersection(+List1, +List2, -Intersection)
intersection([], _, []).
intersection([H|T], L2, [H|Rest]) :-
    member(H, L2),
    !,
    intersection(T, L2, Rest).
intersection([_|T], L2, Rest) :-
    intersection(T, L2, Rest).

% max_member(-Max, +List)
max_member(Max, [Max]) :- !.
max_member(Max, [H|T]) :-
    max_member(M, T),
    (   H > M
    ->  Max = H
    ;   Max = M
    ).

% min_member(-Min, +List)
min_member(Min, [Min]) :- !.
min_member(Min, [H|T]) :-
    min_member(M, T),
    (   H < M
    ->  Min = H
    ;   Min = M
    ).

% sumlist(+List, -Sum)
sumlist([], 0).
sumlist([H|T], Sum) :-
    sumlist(T, RestSum),
    Sum is H + RestSum.

% length(?List, ?Length)
length([], 0).
length([_|Tail], N) :-
    length(Tail, M),
    N is M + 1.

% flatten(+NestedList, -FlatList)
flatten([], []).
flatten([H|T], Flat) :-
    !,
    flatten(H, FlatH),
    flatten(T, FlatT),
    append(FlatH, FlatT, Flat).
flatten(X, [X]).

% reverse(+List, -Reversed)
reverse(List, Reversed) :-
    reverse_acc(List, [], Reversed).

reverse_acc([], Acc, Acc).
reverse_acc([H|T], Acc, Reversed) :-
    reverse_acc(T, [H|Acc], Reversed).

% list_to_set(+List, -Set)
% Removes duplicates, keeps first occurrence
list_to_set(List, Set) :-
    list_to_set_(List, [], Set).
list_to_set_([], _, []).
list_to_set_([H|T], Seen, [H|Set]) :-
    \\+ member(H, Seen),
    list_to_set_(T, [H|Seen], Set).
list_to_set_([H|T], Seen, Set) :-
    member(H, Seen),
    list_to_set_(T, Seen, Set).

% plunit_set_equal(+Actual, +Expected)
% Same values, ignoring order and repetitions: the check of a set(V == L) test
plunit_set_equal(Actual, Expected) :-
    forall(member(X, Actual), member(X, Expected)),
    forall(member(Y, Expected), member(Y, Actual)).

% nth0(?Index, ?List, ?Elem)
% Index starts at 0
nth0(Index, List, Elem) :-
    nth_from_(List, 0, Index, Elem).

% nth1(?Index, ?List, ?Elem)
% Index starts at 1
nth1(Index, List, Elem) :-
    nth_from_(List, 1, Index, Elem).

% nth_from_(?List, +Base, ?Index, ?Elem): counts up from Base, so Index may be unbound
nth_from_([H|_], Base, Base, H).
nth_from_([_|T], Base, Index, Elem) :-
    Next is Base + 1,
    nth_from_(T, Next, Index, Elem).

% append/3 (needed for flatten and union)
append([], L, L).
append([H|T], L, [H|R]) :-
    append(T, L, R).

% true/0 always succeeds; fail/0 never does
true.
fail :-
    \\+ true.

% member/2 (needed for many predicates)
member(H, [H|_]).
member(H, [_|T]) :-
    member(H, T).

% exclude(+Pred, +List, -Filtered)
% Removes elements satisfying Pred
exclude(_, [], []).
exclude(Pred, [H|T], Rest) :-
    (   call(Pred, H)
    ->  exclude(Pred, T, Rest)
    ;   Rest = [H|Rest2],
        exclude(Pred, T, Rest2)
    ).

% Arithmetic predicates
abs(X, Y) :- Y is abs(X).
round(X, Y) :- Y is round(X).
sqrt(X, Y) :- Y is sqrt(X).


max_list([X], X).
max_list([H|T], Max) :-
    max_list(T, MaxTail),
    Max is max(H, MaxTail).
`