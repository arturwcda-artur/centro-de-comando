-- 0042 — Marcos acompanham o cronograma vigente (RN-69)
-- Antes, a leitura criava e atualizava marcos, mas nunca retirava: o marco que saía do arquivo continuava como vencido.
-- Sai só o marco em aberto que veio de uma versão anterior da obra. Ficam os concluídos, os contratuais e os que não
-- vieram de cronograma. As versões antigas e a auditoria guardam o que saiu.

create function app.sincronizar_marcos(p_versao uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_obra  uuid;
  v_marco record;
begin
  select obra_id into v_obra from public.cronograma_versoes where id = p_versao and tipo = 'vigente';
  if not found then
    raise exception 'Só o cronograma vigente alimenta os marcos';
  end if;

  for v_marco in
    select nome, fim_previsto, fim_real, nome ilike '%limite contratual%' as contratual
      from public.atividades_cronograma where versao_id = p_versao and marco
  loop
    update public.marcos
       set data_prevista = v_marco.fim_previsto,
           data_real = v_marco.fim_real,
           contratual = v_marco.contratual,
           data_contratual = case when v_marco.contratual then v_marco.fim_previsto else data_contratual end
     where obra_id = v_obra and nome = v_marco.nome;
    if not found then
      insert into public.marcos (obra_id, nome, contratual, data_contratual, data_prevista, data_real)
      values (v_obra, v_marco.nome, v_marco.contratual, case when v_marco.contratual then v_marco.fim_previsto end, v_marco.fim_previsto, v_marco.fim_real);
    end if;
  end loop;

  delete from public.marcos m
   where m.obra_id = v_obra
     and m.data_real is null
     and not m.contratual
     and not exists (select 1 from public.atividades_cronograma a where a.versao_id = p_versao and a.marco and a.nome = m.nome)
     and exists (
       select 1
         from public.atividades_cronograma a
         join public.cronograma_versoes v on v.id = a.versao_id
        where v.obra_id = v_obra and v.id <> p_versao and a.marco and a.nome = m.nome);
end;
$$;
revoke all on function app.sincronizar_marcos(uuid) from public, anon, authenticated, service_role;

-- Igual à 0019, com os marcos na função acima, também quando o arquivo volta a um conteúdo já lido
create or replace function public.importar_cronograma(payload jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_arquivo   public.cronograma_arquivos;
  v_existente public.cronograma_versoes;
  v_hash      text := payload->>'hash';
  v_id_ext    text;
  v_tipo      text;
  v_versao    uuid;
begin
  select * into v_arquivo from public.cronograma_arquivos where id = (payload->>'arquivo_id')::uuid;
  if not found then
    raise exception 'Arquivo de cronograma não cadastrado';
  end if;
  v_id_ext := v_arquivo.id::text || ':' || v_hash;

  select * into v_existente from public.cronograma_versoes where fonte = 'msproject' and id_externo = v_id_ext;
  if found then
    -- O arquivo voltou a um conteúdo já lido: a versão guardada volta a valer
    if v_arquivo.papel = 'vigente' and v_existente.tipo <> 'vigente' then
      update public.cronograma_versoes set tipo = 'historico' where obra_id = v_arquivo.obra_id and tipo = 'vigente';
      update public.cronograma_versoes set tipo = 'vigente' where id = v_existente.id;
      perform app.sincronizar_marcos(v_existente.id);
    end if;
    update public.cronograma_arquivos set ultimo_hash = v_hash, ultima_leitura_em = now(), ultimo_erro = null where id = v_arquivo.id;
    return 'igual';
  end if;

  v_tipo := v_arquivo.papel;
  if v_arquivo.papel = 'vigente' then
    update public.cronograma_versoes set tipo = 'historico' where obra_id = v_arquivo.obra_id and tipo = 'vigente';
  elsif v_arquivo.papel = 'linha_base'
    and exists (select 1 from public.cronograma_versoes where obra_id = v_arquivo.obra_id and tipo = 'linha_base') then
    v_tipo := 'reprogramacao'; -- a linha de base só muda por decisão do proprietário
  end if;

  insert into public.cronograma_versoes
    (obra_id, nome, tipo, arquivo_origem, arquivo_id, fonte, id_externo, importado_em, atualizado_em_origem, hash_conteudo, status_sync)
  values
    (v_arquivo.obra_id, coalesce(payload->>'nome', 'Cronograma'), v_tipo, v_arquivo.caminho, v_arquivo.id, 'msproject', v_id_ext, now(),
     (payload->>'atualizado_em_origem')::timestamptz, v_hash, 'sincronizado')
  returning id into v_versao;

  insert into public.atividades_cronograma
    (versao_id, uid_project, edt, nome, nivel, resumo, marco, critica, duracao_dias, inicio_previsto, fim_previsto, inicio_real, fim_real, percentual, custo)
  select v_versao, a.uid, a.edt, coalesce(nullif(a.nome, ''), '(sem nome)'), coalesce(a.nivel, 1), coalesce(a.resumo, false), coalesce(a.marco, false),
         coalesce(a.critica, false), a.duracao_dias, a.inicio_previsto, a.fim_previsto, a.inicio_real, a.fim_real, coalesce(a.percentual, 0), a.custo
    from jsonb_to_recordset(payload->'atividades') as a(
      uid integer, edt text, nome text, nivel smallint, resumo boolean, marco boolean, critica boolean, duracao_dias numeric,
      inicio_previsto date, fim_previsto date, inicio_real date, fim_real date, percentual numeric, custo numeric);

  insert into public.dependencias (atividade_id, predecessora_id, tipo, defasagem_dias)
  select sucessora.id, predecessora.id, d.tipo, coalesce(d.defasagem_dias, 0)
    from jsonb_to_recordset(coalesce(payload->'dependencias', '[]'::jsonb)) as d(uid integer, predecessora_uid integer, tipo text, defasagem_dias numeric)
    join public.atividades_cronograma sucessora on sucessora.versao_id = v_versao and sucessora.uid_project = d.uid
    join public.atividades_cronograma predecessora on predecessora.versao_id = v_versao and predecessora.uid_project = d.predecessora_uid
  on conflict do nothing;

  if v_arquivo.papel = 'vigente' then
    perform app.sincronizar_marcos(v_versao);
  end if;

  update public.cronograma_arquivos set ultimo_hash = v_hash, ultima_leitura_em = now(), ultimo_erro = null where id = v_arquivo.id;
  return 'criada';
end;
$$;

-- Cronogramas já lidos: retira agora o que sobrou das versões anteriores
select app.sincronizar_marcos(id) from public.cronograma_versoes where tipo = 'vigente';
