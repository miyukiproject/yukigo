import type { ASTNode } from "../globals/generics.js";

// TypeScript requires the base constructor of a mixin class to be typed with
// `any[]` (TS2545); `never[]` and `unknown[]` are rejected. The type is never
// invoked, so the sloppy element type cannot leak into call sites.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- TS mixin requirement (TS2545).
export type VisitorConstructor<T = TraverseBase> = abstract new (...args: any[]) => T;

export type TraverserClass<
  TBase extends VisitorConstructor,
  TVisitor,
> = abstract new (...args: unknown[]) => InstanceType<TBase> & TVisitor;

export interface BaseVisitor<TReturn> {
  visit(node: ASTNode): TReturn;
  fallback(node: ASTNode): TReturn;
}

export abstract class TraverseBase implements BaseVisitor<void> {
  visit(node: ASTNode): void {
    node.accept(this);
  }

  public traverseCollection(nodes: ASTNode[]): void {
    nodes.forEach((node) => node.accept(this));
  }
  public traverseBinary(node: { left: ASTNode; right: ASTNode }): void {
    node.left.accept(this);
    node.right.accept(this);
  }
  public traverseUnary(node: { operand: ASTNode }): void {
    node.operand.accept(this);
  }
  abstract fallback(node: ASTNode): void;
}
