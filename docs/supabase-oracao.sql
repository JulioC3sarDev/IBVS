-- Líderes também recebem os pedidos de oração. Já está incluído no supabase-completo.sql.
drop policy if exists "ver mensagens" on public.mensagens;
create policy "ver mensagens" on public.mensagens for select to authenticated using (
  usuario = auth.uid() or public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and (tipo = 'oracao' or (tipo = 'servir' and ministerio = any (public.meus_ministerios())))));
drop policy if exists "marcar lida" on public.mensagens;
create policy "marcar lida" on public.mensagens for update to authenticated using (
  public.meu_papel() >= 'pastor'
  or (public.meu_papel() = 'lider' and (tipo = 'oracao' or (tipo = 'servir' and ministerio = any (public.meus_ministerios())))));
